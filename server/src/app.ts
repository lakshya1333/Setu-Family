import express, { type ErrorRequestHandler } from "express";
import { z } from "zod";
import { extract } from "./extract.js";
import { redact } from "./redact.js";
import { SarvamError, type Complete } from "./sarvam.js";
import type { Store } from "./store.js";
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

export function createApp(store: Store, complete: Complete | null) {
  const app = express();
  // Only the local web app may call this API. Without sign-in, never expose it to the internet.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return void res.status(403).json({ error: "Origin not allowed." });
    next();
  });
  app.use(express.json({ limit: "3mb" }));

  app.get("/api/health", (_req, res) => void res.json({ sarvam: !!complete, storage: store.kind }));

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

  app.get("/api/items", async (_req, res) => void res.json(await store.list()));

  app.post("/api/items", async (req, res) => {
    const { items } = z.object({ items: z.array(Item).max(500) }).parse(req.body);
    res.json({ added: await store.add(items) });
  });

  app.patch("/api/items/:id", async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const patch = z
      .object({ status: z.enum(["open", "done", "cancelled", "dismissed"]), dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() })
      .partial()
      .strict()
      .parse(req.body);
    const item = await store.update(id, patch);
    if (!item) return void res.status(404).json({ error: "That item no longer exists." });
    res.json(item);
  });

  app.delete("/api/items", async (_req, res) => {
    await store.clear();
    res.status(204).end();
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof z.ZodError) return void res.status(400).json({ error: "The request was not in the expected format." });
    if (err?.type === "entity.too.large") return void res.status(413).json({ error: "That chat is too large. Upload a file under 2 MB." });
    console.error(err instanceof Error ? err.message : err);
    res.status(500).json({ error: "Something went wrong on the server. Retry, and check the terminal if it continues." });
  };
  app.use(onError);
  return app;
}
