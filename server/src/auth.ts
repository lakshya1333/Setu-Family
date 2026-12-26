/**
 * One shared family passcode for one family's deployment. It is compared on the server and never stored;
 * the browser only holds a signed, expiring, HttpOnly cookie.
 */
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import express, { type Express, type Request, type RequestHandler } from "express";
import { z } from "zod";

export type Access = {
  passcode?: string;
  origin?: string;
  dailyLimit?: number;
  /** Public demo: answers visitors who have not signed in, from sample data only. */
  guest?: { app: Express; chat: string; dailyLimit?: number };
};

const COOKIE = "setu_session";
const DAYS = 30;
const WINDOW = 15 * 60_000;
const MAX_WRONG = 20;
const NOT_SAVED = "This is the public demo, so nothing is saved. Sign in with the family passcode to make changes.";
/** All a visitor may call. Everything else is refused before it reaches any data. */
const GUEST = new Set(["GET /api/items", "GET /api/guides", "GET /api/requests", "POST /api/transcribe", "POST /api/ask", "POST /api/speak", "POST /api/read", "POST /api/dictate", "POST /api/suggest", "POST /api/imports/preview", "POST /api/imports/extract"]);
const GUEST_PER_MINUTE = 40;
const GUEST_TEXT: Record<string, [field: string, max: number]> = { "/api/ask": ["question", 300], "/api/suggest": ["message", 300], "/api/speak": ["text", 900] };
/** Routes that spend Sarvam credits, and how much of the daily allowance each uses. */
const COSTS: Record<string, number> = { "/api/imports/extract": 10, "/api/transcribe": 1, "/api/ask": 1, "/api/speak": 1, "/api/read": 5, "/api/dictate": 1, "/api/suggest": 1, "/api/messages": 50 };

/** Counts Sarvam use and says whether it still fits today. */
function allowance(limit: number) {
  let day = "";
  let used = 0;
  return (cost: number) => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) [day, used] = [today, 0];
    if (used + cost > limit) return false;
    used += cost;
    return true;
  };
}
const LIMIT_REACHED = "Today's Sarvam limit for this site is used up. It resets at 5:30 am IST.";

export function addSignIn(app: Express, { passcode, origin, dailyLimit = 300, guest }: Access) {
  if (!passcode) {
    app.get("/api/session", (_req, res) => void res.json({ required: false, signedIn: true, demo: false }));
    return;
  }
  const key = scryptSync(passcode, "setu-family-session", 32);
  const sign = (expires: string) => createHmac("sha256", key).update(expires).digest("base64url");
  const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
  const signedIn = (req: Request) => {
    const token = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1] ?? "";
    const [expires = "", mac = ""] = token.split(".");
    return +expires > Date.now() && same(Buffer.from(mac), Buffer.from(sign(expires)));
  };
  const cookie = (value: string, seconds: number) =>
    `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${origin?.startsWith("https:") ? "; Secure" : ""}`;

  let wrong: number[] = [];
  app.get("/api/session", (req, res) => void res.json({ required: true, signedIn: signedIn(req), demo: !!guest }));
  app.post("/api/session", express.json({ limit: "2kb" }), (req, res) => {
    const given = z.object({ passcode: z.string().max(200) }).safeParse(req.body);
    wrong = wrong.filter((t) => t > Date.now() - WINDOW);
    if (wrong.length >= MAX_WRONG) return void res.status(429).json({ error: "Too many wrong tries. Wait 15 minutes, then try again." });
    if (!given.success || !same(scryptSync(given.data.passcode, "setu-family-session", 32), key)) {
      wrong.push(Date.now());
      return void res.status(401).json({ error: "That passcode is not right." });
    }
    const expires = String(Date.now() + DAYS * 86_400_000);
    res.setHeader("Set-Cookie", cookie(`${expires}.${sign(expires)}`, DAYS * 86_400));
    res.json({ required: true, signedIn: true, demo: !!guest });
  });
  app.delete("/api/session", (_req, res) => {
    res.setHeader("Set-Cookie", cookie("", 0));
    res.status(204).end();
  });

  const family = allowance(dailyLimit);
  const visitors = allowance(guest?.dailyLimit ?? 200);
  let recent: { at: number; cost: number }[] = [];
  const json = express.json({ limit: "8kb" });

  const forGuest = (route: string, cost: number): RequestHandler => (req, res, next) => {
    if (!GUEST.has(`${req.method} ${route}`)) return void res.status(403).json({ error: NOT_SAVED });
    if (+(req.headers["content-length"] ?? 0) > 1_500_000 && (route === "/api/transcribe" || route === "/api/dictate" || route === "/api/read")) return void res.status(413).json({ error: "That file is too large for the demo." });
    const go = () => {
      recent = recent.filter((r) => r.at > Date.now() - 60_000);
      if (cost && recent.reduce((n, r) => n + r.cost, 0) + cost > GUEST_PER_MINUTE) return void res.status(429).json({ error: "The demo is busy. Wait a minute, then try again." });
      if (cost && !visitors(cost)) return void res.status(429).json({ error: LIMIT_REACHED });
      if (cost) recent.push({ at: Date.now(), cost });
      guest!.app(req, res, next);
    };
    // A visitor's chat file is never read: the sample chat stands in for it.
    if (route.startsWith("/api/imports/")) {
      req.resume();
      req.on("end", () => {
        req.body = { text: guest!.chat };
        go();
      });
      return;
    }
    const cap = GUEST_TEXT[route];
    if (!cap) return void go();
    json(req, res, (err) => {
      if (err) return next(err);
      const value = (req.body as Record<string, unknown> | undefined)?.[cap[0]];
      if (typeof value === "string" && value.length > cap[1]) return void res.status(413).json({ error: "That is too long for the demo." });
      go();
    });
  };

  app.use((req, res, next) => {
    // Routes match regardless of case or a trailing slash, so compare the same way.
    const route = req.path.toLowerCase().replace(/\/+$/, "");
    if (route === "/api/health") return next();
    const cost = req.method === "POST" ? (COSTS[route] ?? 0) : 0;
    if (!signedIn(req)) {
      if (guest) return void forGuest(route, cost)(req, res, next);
      return void res.status(401).json({ error: "Sign in with your family passcode." });
    }
    if (cost && !family(cost)) return void res.status(429).json({ error: LIMIT_REACHED });
    next();
  });
}
