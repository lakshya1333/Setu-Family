/**
 * One shared family passcode for one family's deployment. It is compared on the server and never stored;
 * the browser only holds a signed, expiring, HttpOnly cookie.
 */
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import express, { type Express, type Request } from "express";
import { z } from "zod";

export type Access = { passcode?: string; origin?: string; dailyLimit?: number };

const COOKIE = "setu_session";
const DAYS = 30;
const WINDOW = 15 * 60_000;
const MAX_WRONG = 20;
/** Routes that spend Sarvam credits, and how much of the daily allowance each uses. */
const COSTS: Record<string, number> = { "/api/imports/extract": 10, "/api/transcribe": 1, "/api/ask": 1, "/api/speak": 1 };

export function addSignIn(app: Express, { passcode, origin, dailyLimit = 300 }: Access) {
  if (!passcode) {
    app.get("/api/session", (_req, res) => void res.json({ required: false, signedIn: true }));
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
  app.get("/api/session", (req, res) => void res.json({ required: true, signedIn: signedIn(req) }));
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
    res.json({ required: true, signedIn: true });
  });
  app.delete("/api/session", (_req, res) => {
    res.setHeader("Set-Cookie", cookie("", 0));
    res.status(204).end();
  });

  let day = "";
  let used = 0;
  app.use((req, res, next) => {
    // Routes match regardless of case or a trailing slash, so compare the same way.
    const route = req.path.toLowerCase().replace(/\/+$/, "");
    if (route === "/api/health") return next();
    if (!signedIn(req)) return void res.status(401).json({ error: "Sign in with your family passcode." });
    const cost = req.method === "POST" ? (COSTS[route] ?? 0) : 0;
    if (cost) {
      const today = new Date().toISOString().slice(0, 10);
      if (today !== day) [day, used] = [today, 0];
      if (used + cost > dailyLimit) return void res.status(429).json({ error: "Today's Sarvam limit for this site is used up. It resets at 5:30 am IST." });
      used += cost;
    }
    next();
  });
}
