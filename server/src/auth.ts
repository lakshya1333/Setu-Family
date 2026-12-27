/**
 * Decides who is asking before any data route runs. A signed-in family member gets their own family's store;
 * a visitor gets the read-only public demo, or nothing.
 */
import express, { type Express, type RequestHandler } from "express";
import { accountRoutes, type Accounts } from "./accounts.js";
import { TALK_ROUTE } from "./talk.js";

export type Access = {
  accounts?: Accounts;
  origin?: string;
  /** Sarvam credit allowance per day: for each family, and for all families together. */
  familyLimit?: number;
  totalLimit?: number;
  signupsPerDay?: number;
  /** Public demo: answers visitors who have not signed in, from sample data only. */
  guest?: { app: Express; chat: string; dailyLimit?: number };
};

const NOT_SAVED = "This is the public demo, so nothing is saved. Create your own family to make changes.";
/** All a visitor may call. Everything else is refused before it reaches any data. */
const GUEST = new Set(["GET /api/items", "GET /api/guides", "GET /api/requests", "POST /api/transcribe", "POST /api/ask", "POST /api/speak", "POST /api/read", "POST /api/dictate", "POST /api/suggest", "POST /api/imports/preview", "POST /api/imports/extract", `GET ${TALK_ROUTE}`]);
const GUEST_PER_MINUTE = 40;
const GUEST_TEXT: Record<string, [field: string, max: number]> = { "/api/ask": ["question", 300], "/api/suggest": ["message", 300], "/api/speak": ["text", 900] };
/** Routes that spend Sarvam credits, and how much of the daily allowance each uses. */
const COSTS: Record<string, number> = { "/api/imports/extract": 10, "/api/transcribe": 1, "/api/ask": 1, "/api/speak": 1, "/api/read": 5, "/api/dictate": 1, "/api/suggest": 1, "/api/messages": 50, [TALK_ROUTE]: 10 };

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
const LIMIT_REACHED = "Today's Sarvam limit is used up. It resets at 5:30 am IST.";

export function addSignIn(app: Express, { accounts, origin, familyLimit = 150, totalLimit = 600, signupsPerDay, guest }: Access) {
  // No accounts: the app behind the public demo, and tests of single routes. Never listens on its own.
  if (!accounts) return;
  const { current } = accountRoutes(app, accounts, { origin, demo: !!guest, signupsPerDay });

  const total = allowance(totalLimit);
  const perFamily = new Map<string, ReturnType<typeof allowance>>();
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

  app.use(async (req, res, next) => {
    // Routes match regardless of case or a trailing slash, so compare the same way.
    const route = req.path.toLowerCase().replace(/\/+$/, "");
    if (route === "/api/health") return next();
    // A voice call starts with a GET, so it is counted whatever the method.
    const cost = req.method === "POST" || route === TALK_ROUTE ? (COSTS[route] ?? 0) : 0;
    // Answers depend on who is asking, so no cache may keep them.
    res.setHeader("Cache-Control", "no-store");
    const user = await current(req);
    if (!user) {
      if (guest) return void forGuest(route, cost)(req, res, next);
      return void res.status(401).json({ error: "Sign in first." });
    }
    if (user.role !== "owner" && user.role !== "member") return void res.status(403).json({ error: "Create or join a family first.", noFamily: true });
    if (route === "/api/items" && req.method === "DELETE" && user.role !== "owner") return void res.status(403).json({ error: "Only the family owner can delete all saved data." });
    if (cost) {
      let mine = perFamily.get(user.familyId);
      if (!mine) perFamily.set(user.familyId, (mine = allowance(familyLimit)));
      if (!mine(cost) || !total(cost)) return void res.status(429).json({ error: LIMIT_REACHED });
    }
    res.locals.store = accounts.families(user.familyId);
    res.locals.user = user;
    next();
  });
}
