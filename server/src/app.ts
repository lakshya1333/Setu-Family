import { connectorRoutes } from "./connector.js";
import express, { type ErrorRequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { answerFromGuides } from "./assistant.js";
import type { User } from "./accounts.js";
import { addSignIn, type Access } from "./auth.js";
import { extract } from "./extract.js";
import type { Dubbing } from "./dub.js";
import type { Documents } from "./documents.js";
import type { Extras } from "./extras.js";
import { explainPaper } from "./explain.js";
import { LANGUAGE_CODES, type Language } from "./languages.js";
import { redact } from "./redact.js";
import { SarvamError, type Complete } from "./sarvam.js";
import type { Store } from "./store.js";
import { TALK_ROUTE, type Talk } from "./talk.js";
import type { Guide, HelpRequest, VideoMessage } from "./types.js";
import type { Voice } from "./voice.js";
import { parseChat } from "./whatsapp.js";

export const MAX_MESSAGES = 600;

const Source = z.object({ messageId: z.string(), sender: z.string(), at: z.string(), text: z.string() });
const Item = z.object({
  id: z.string().uuid(),
  type: z.enum(["question", "request", "promise", "date", "info"]),
  summary: z.string(),
  suggestedAction: z.string(),
  person: z.string(),
  dueDate: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  status: z.enum(["open", "done", "cancelled", "dismissed"]),
  quote: z.string(),
  source: Source,
  context: z.array(Source),
  answer: Source.nullable(),
  mine: z.boolean().optional(),
  demo: z.boolean().optional(),
});

const NO_KEY = "Sarvam is not connected. Add SARVAM_API_KEY to the .env file and restart.";
const Lang = z.enum(LANGUAGE_CODES);
const Words = (max: number) => z.string().trim().min(1).max(max);

export function createApp(store: Store, complete: Complete | null, voice: Voice | null = null, access: Access = {}, documents: Documents | null = null, extras: Extras | null = null, dubbing: Dubbing | null = null, talk: Talk | null = null) {
  const app = express();
  // Ahead of the origin and sign-in checks: agent workspaces call it from their own address, and it holds only the sample family.
  connectorRoutes(app);
  // Only the web app may call this API: on this computer, or at the deployed address.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    // The address Render gives keeps working after a custom domain is added.
    const render = process.env.RENDER_EXTERNAL_URL?.replace(/\/+$/, "");
    if (origin && origin !== access.origin && origin !== render && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return void res.status(403).json({ error: "Origin not allowed." });
    next();
  });
  addSignIn(app, access);
  /** The signed-in family's own data. Without accounts, the one store this app was given. */
  const data = (res: express.Response): Store => res.locals.store ?? store;
  const viewer = (res: express.Response) => res.locals.user as User | undefined;
  app.use(express.json({ limit: "3mb" }));

  app.get("/api/health", (_req, res) => void res.json({ sarvam: !!complete, storage: store.kind, talk: !!talk }));

  // Reads the file without sending anything to Sarvam, so the person can check it first.
  app.post("/api/imports/preview", (req, res) => {
    const { text } = z.object({ text: z.string().min(1).max(2_000_000) }).parse(req.body);
    const parsed = parseChat(text);
    if (!parsed.messages.length) return void res.status(422).json({ error: "No chat messages found. Export the chat from WhatsApp and upload that .txt file." });
    const used = parsed.messages.slice(-MAX_MESSAGES);
    res.json({
      total: parsed.messages.length,
      used: used.length,
      participants: parsed.participants,
      from: used[0].at,
      to: used.at(-1)!.at,
      dateOrder: parsed.dateOrder,
      ambiguousDates: parsed.ambiguousDates,
      hidden: used.reduce((n, m) => n + redact(m.text).count, 0),
    });
  });

  // Streams one JSON object per line so the screen shows real progress.
  app.post("/api/imports/extract", async (req, res) => {
    const body = z.object({ text: z.string().min(1).max(2_000_000), limit: z.number().int().positive().max(MAX_MESSAGES).default(MAX_MESSAGES) }).parse(req.body);
    if (!complete) return void res.status(503).json({ error: "Sarvam is not connected. Add SARVAM_API_KEY to the .env file and restart." });
    const parsed = parseChat(body.text);
    if (!parsed.messages.length) return void res.status(422).json({ error: "No chat messages found. Export the chat from WhatsApp and upload that .txt file." });

    const messages = parsed.messages.slice(-body.limit).map((m) => ({ ...m, text: redact(m.text).text }));

    res.writeHead(200, { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache, no-transform" });
    const send = (event: object) => res.write(JSON.stringify(event) + "\n");
    try {
      const { items, rejected } = await extract(messages, complete, (p) => send({ type: "progress", ...p }));
      send({ type: "result", items, rejected });
    } catch (e) {
      console.error("Extraction failed:", e instanceof Error ? e.message : e);
      send({ type: "error", error: e instanceof SarvamError ? e.message : "The import failed while reading Sarvam's reply. Retry it." });
    }
    res.end();
  });

  // "mine" means: sent or promised by whoever is looking, not by whichever relative imported it.
  app.get("/api/items", async (_req, res) => {
    const me = viewer(res)?.id;
    res.json((await data(res).list()).map(({ savedBy, ...i }) => (savedBy && savedBy !== me ? { ...i, mine: false } : i)));
  });

  app.post("/api/items", async (req, res) => {
    const { items } = z.object({ items: z.array(Item).max(500) }).parse(req.body);
    res.json({ added: await data(res).add(items.map((i) => ({ ...i, savedBy: viewer(res)?.id }))) });
  });

  app.patch("/api/items/:id", async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const patch = z
      .object({ status: z.enum(["open", "done", "cancelled", "dismissed"]), dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() })
      .partial()
      .strict()
      .parse(req.body);
    const item = await data(res).update(id, patch);
    if (!item) return void res.status(404).json({ error: "That item no longer exists." });
    res.json(item);
  });

  app.delete("/api/items", async (_req, res) => {
    await data(res).clear();
    res.status(204).end();
  });

  app.get("/api/guides", async (_req, res) => void res.json(await data(res).docs<Guide>("guide")));

  const saveGuide = async (to: Store, title: string, body: string) => {
    const guide: Guide = { id: randomUUID(), title: redact(title).text, body: redact(body).text, updatedAt: new Date().toISOString() };
    await to.putDoc("guide", guide);
    return guide;
  };

  app.post("/api/guides", async (req, res) => {
    const { title, body } = z.object({ title: Words(200), body: Words(3000) }).parse(req.body);
    res.json(await saveGuide(data(res), title, body));
  });

  app.delete("/api/guides/:id", async (req, res) => {
    await data(res).removeDoc("guide", z.string().uuid().parse(req.params.id));
    res.status(204).end();
  });

  app.get("/api/requests", async (_req, res) => void res.json(await data(res).docs<HelpRequest>("request")));

  app.post("/api/requests", async (req, res) => {
    const { question, language } = z.object({ question: Words(500), language: Lang }).parse(req.body);
    const clean = redact(question).text;
    // An English copy for the child. A failed translation must not lose the parent's question.
    let english = "";
    if (documents && language !== "en-IN") english = await documents.translate(clean, language, "en-IN").catch(() => "");
    const request: HelpRequest = { id: randomUUID(), question: clean, english, language, status: "open", answer: "", from: viewer(res)?.name, fromId: viewer(res)?.id, createdAt: new Date().toISOString() };
    await data(res).putDoc("request", request);
    res.json(request);
  });

  // Someone else in the family has these questions on screen. The first to see one is remembered.
  app.post("/api/requests/seen", async (req, res) => {
    const { ids } = z.object({ ids: z.array(z.string().uuid()).max(20) }).parse(req.body);
    const user = viewer(res);
    if (user) {
      for (const r of await data(res).docs<HelpRequest>("request")) {
        if (ids.includes(r.id) && !r.seenBy && r.status === "open" && r.fromId !== user.id) await data(res).putDoc<HelpRequest>("request", { ...r, seenBy: user.name });
      }
    }
    res.status(204).end();
  });

  // The child's reply answers the request and becomes a guide, so the next ask is answered at once.
  app.post("/api/requests/:id/answer", async (req, res) => {
    const { answer, fromEnglish } = z.object({ answer: Words(3000), fromEnglish: z.boolean().default(false) }).parse(req.body);
    const request = (await data(res).docs<HelpRequest>("request")).find((r) => r.id === req.params.id);
    if (!request) return void res.status(404).json({ error: "That question no longer exists." });
    if (request.status === "answered") return void res.status(409).json({ error: "That question is already answered." });
    let reply = answer;
    if (fromEnglish && request.language !== "en-IN") {
      if (!documents) return void res.status(503).json({ error: NO_KEY });
      reply = await documents.translate(redact(answer).text, "en-IN", request.language as Language);
    }
    const guide = await saveGuide(data(res), request.question, reply);
    const done: HelpRequest = { ...request, status: "answered", answer: guide.body, answeredBy: viewer(res)?.name };
    await data(res).putDoc("request", done);
    res.json(done);
  });

  // Video messages: family only. The public demo cannot reach these routes.
  app.get("/api/messages", async (_req, res) => void res.json(await data(res).docs<VideoMessage>("message")));

  app.post("/api/messages", express.raw({ type: ["video/mp4", "video/quicktime", "video/webm"], limit: "60mb" }), async (req, res) => {
    const language = Lang.parse(req.query.language);
    if (!dubbing) return void res.status(503).json({ error: NO_KEY });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return void res.status(400).json({ error: "Choose an MP4, MOV or WebM video." });
    const jobId = await dubbing.start(req.body, req.headers["content-type"]!.split(";")[0], language);
    const message: VideoMessage = { id: randomUUID(), jobId, language, createdAt: new Date().toISOString() };
    await data(res).putDoc("message", message);
    res.json(message);
  });

  app.get("/api/messages/:id", async (req, res) => {
    const message = (await data(res).docs<VideoMessage>("message")).find((m) => m.id === req.params.id);
    if (!message) return void res.status(404).json({ error: "That message no longer exists." });
    if (!dubbing) return void res.status(503).json({ error: NO_KEY });
    res.json(await dubbing.status(message.jobId));
  });

  app.delete("/api/messages/:id", async (req, res) => {
    await data(res).removeDoc("message", z.string().uuid().parse(req.params.id));
    res.status(204).end();
  });

  app.post("/api/transcribe", express.raw({ type: "audio/*", limit: "5mb" }), async (req, res) => {
    const language = Lang.parse(req.query.language);
    if (!voice) return void res.status(503).json({ error: NO_KEY });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return void res.status(400).json({ error: "The recording was empty. Try again." });
    const text = await voice.transcribe(req.body, req.headers["content-type"]!, language);
    if (!text) return void res.status(422).json({ error: "I could not hear any words. Hold the phone closer and try again." });
    res.json({ text: redact(text).text });
  });

  // A photo of a bill or letter. It is sent to Sarvam and not stored.
  app.post("/api/read", express.raw({ type: ["image/jpeg", "image/png"], limit: "4mb" }), async (req, res) => {
    const language = Lang.parse(req.query.language);
    if (!documents || !complete) return void res.status(503).json({ error: NO_KEY });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return void res.status(400).json({ error: "Choose a photo of the paper." });
    const paper = redact(await documents.read(req.body, req.headers["content-type"]!)).text;
    if (!paper.trim()) return void res.status(422).json({ error: "No words could be read. Take the photo again in better light." });
    const explained = await explainPaper(paper, language, complete);
    if (!explained) return void res.status(502).json({ error: "The paper could not be explained. Try again." });
    res.json({ ...explained, warning: (await extras?.risky(paper)) ?? false });
  });

  app.post("/api/ask", async (req, res) => {
    const { question, language } = z.object({ question: Words(500), language: Lang }).parse(req.body);
    if (!complete) return void res.status(503).json({ error: NO_KEY });
    const clean = redact(question).text;
    const [answer, warning] = await Promise.all([answerFromGuides(clean, language, await data(res).docs<Guide>("guide"), complete), extras?.risky(clean) ?? false]);
    res.json({ ...answer, warning });
  });

  // The child speaks instead of typing. The words are cleaned up by Sarvam and only returned, not stored.
  app.post("/api/dictate", express.raw({ type: "audio/*", limit: "5mb" }), async (req, res) => {
    if (!extras) return void res.status(503).json({ error: NO_KEY });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return void res.status(400).json({ error: "The recording was empty. Try again." });
    const text = await extras.dictate(req.body, req.headers["content-type"]!);
    if (!text) return void res.status(422).json({ error: "No words were heard. Try again." });
    res.json({ text: redact(text).text });
  });

  // Starts a voice call: the browser gets a one-time address, never the key.
  app.get(TALK_ROUTE, async (_req, res) => {
    if (!talk) return void res.status(503).json({ error: "Voice calls are not set up on this server." });
    res.json(await talk());
  });

  // A suggested reply for the child to edit. Nothing is sent to anyone.
  app.post("/api/suggest", async (req, res) => {
    const { message } = z.object({ message: Words(500) }).parse(req.body);
    if (!extras) return void res.status(503).json({ error: NO_KEY });
    res.json({ draft: await extras.draft(redact(message).text) });
  });

  app.post("/api/speak", async (req, res) => {
    const { text, language } = z.object({ text: Words(3000), language: Lang }).parse(req.body);
    if (!voice) return void res.status(503).json({ error: NO_KEY });
    res.json({ audio: await voice.speak(text, language) });
  });

  // Everything the family has saved, to take elsewhere.
  app.get("/api/export", async (_req, res) => {
    const [items, guides, requests] = await Promise.all([data(res).list(), data(res).docs<Guide>("guide"), data(res).docs<HelpRequest>("request")]);
    res.setHeader("Content-Disposition", 'attachment; filename="setu-family-data.json"');
    res.json({ exportedAt: new Date().toISOString(), items: items.map(({ savedBy, ...i }) => i), guides, requests });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof SarvamError) return void res.status(502).json({ error: err.message });
    if (err instanceof z.ZodError) {
      // Messages written for people are shown; the rest are about the request's shape.
      const said = err.issues.find((i) => /^(Use|Enter) /.test(i.message))?.message;
      return void res.status(400).json({ error: said ?? "The request was not in the expected format." });
    }
    if (err?.type === "entity.too.large") return void res.status(413).json({ error: "That upload is too large." });
    console.error(err instanceof Error ? err.message : err);
    res.status(500).json({ error: "Something went wrong on the server. Retry, and check the terminal if it continues." });
  };
  app.use(onError);
  return app;
}
