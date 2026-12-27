/**
 * People, families and sign-ins.
 * A person belongs to at most one family. An invite code only lets someone ask to join: the owner approves
 * each person, so a code that leaks shows nothing by itself.
 */
import { randomUUID } from "node:crypto";
import express, { type Express, type Request, type Response } from "express";
import { z } from "zod";
import { LANGUAGE_CODES } from "./languages.js";
import { code, digest, hash, matches, tidy, token } from "./passwords.js";
import type { Records } from "./records.js";
import type { Store } from "./store.js";

export const RELATIONS = ["mum", "dad", "son", "daughter", "grandparent", "other"] as const;

export type User = {
  id: string;
  /** Email address or mobile number, used to sign in. Not verified. */
  login: string;
  name: string;
  relation: (typeof RELATIONS)[number];
  language: string;
  password: string;
  recovery: string;
  familyId: string;
  role: "owner" | "member" | "pending" | "none";
  createdAt: string;
};
export type Family = { id: string; name: string; code: string; codeExpires: string };
type Session = { id: string; userId: string; expires: string };

export type Accounts = { records: Records; families: (familyId: string) => Store };

const COOKIE = "setu_session";
const DAYS = 30;
const CODE_DAYS = 7;
const MAX_MEMBERS = 12;
const WINDOW = 15 * 60_000;

/** Email, or a 10 to 15 digit mobile number with any spaces and dashes removed. */
export function cleanLogin(typed: string) {
  const value = typed.trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120) return value;
  const digits = value.replace(/[\s()-]/g, "");
  if (!/^\+?\d{10,15}$/.test(digits)) return null;
  // 98765 43210 and +91 98765 43210 are the same phone.
  return digits.replace(/^\+?91(?=\d{10}$)/, "").replace(/^\+/, "");
}

const Password = z.string().min(8, "Use at least 8 characters for the password.").max(200);
const Name = z.string().trim().min(1, "Enter your name.").max(60);
const Profile = z.object({ name: Name, relation: z.enum(RELATIONS), language: z.enum(LANGUAGE_CODES) });
const newExpiry = () => new Date(Date.now() + CODE_DAYS * 86_400_000).toISOString();

/** Counts events in a time window, per key. */
function limiter(max: number, windowMs: number) {
  const seen = new Map<string, number[]>();
  const recent = (key: string) => (seen.get(key) ?? []).filter((t) => t > Date.now() - windowMs);
  return {
    full: (key: string) => recent(key).length >= max,
    add: (key: string) => {
      if (seen.size > 10_000) seen.clear();
      seen.set(key, [...recent(key), Date.now()]);
    },
    reset: (key: string) => void seen.delete(key),
  };
}

export function accountRoutes(app: Express, { records, families }: Accounts, options: { origin?: string; demo: boolean; signupsPerDay?: number }) {
  const json = express.json({ limit: "4kb" });
  const wrongFor = limiter(8, WINDOW);
  const wrongAll = limiter(200, WINDOW);
  const signups = limiter(options.signupsPerDay ?? 100, 86_400_000);
  const joins = limiter(10, WINDOW);
  const badLinks = limiter(100, WINDOW);

  const cookie = (value: string, seconds: number) =>
    `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${options.origin?.startsWith("https:") ? "; Secure" : ""}`;
  const sessionId = (req: Request) => {
    const value = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];
    return value ? digest(value) : "";
  };

  /** The signed-in person, or null. */
  const current = async (req: Request): Promise<User | null> => {
    const id = sessionId(req);
    if (!id) return null;
    const session = await records.get<Session>("session", id);
    if (!session) return null;
    if (Date.parse(session.expires) < Date.now()) return void (await records.del("session", id)), null;
    return records.get<User>("user", session.userId);
  };

  const startSession = async (res: Response, user: User) => {
    const value = token();
    await records.put<Session>("session", { id: digest(value), userId: user.id, expires: new Date(Date.now() + DAYS * 86_400_000).toISOString() });
    res.setHeader("Set-Cookie", cookie(value, DAYS * 86_400));
  };
  const endAllSessions = async (userId: string) => {
    for (const s of await records.find<Session>("session", "userId", userId)) await records.del("session", s.id);
  };

  /** Asking for the password again, with the same slowing-down as signing in: a borrowed session cannot guess it. */
  const confirms = async (user: User, password: string) => {
    if (wrongFor.full(user.login)) return false;
    const ok = await matches(password, user.password);
    if (!ok) wrongFor.add(user.login);
    return ok;
  };

  const members = (familyId: string) => records.find<User>("user", "familyId", familyId);
  const publicUser = (u: User) => ({ id: u.id, name: u.name, relation: u.relation, role: u.role });
  const describe = async (user: User) => {
    const family = user.familyId ? await records.get<Family>("family", user.familyId) : null;
    return {
      required: true,
      signedIn: true,
      demo: options.demo,
      user: { ...publicUser(user), login: user.login, language: user.language, hasRecovery: !!user.recovery },
      family: family && { name: family.name },
    };
  };

  const ownerName = async (familyId: string) => (await members(familyId)).find((m) => m.role === "owner")?.name ?? "";
  /** The family an invite points to, or why it cannot be used. */
  const invited = async (typed: string) => {
    const [family] = await records.find<Family>("family", "code", tidy(typed));
    if (!family || Date.parse(family.codeExpires) < Date.now()) return { problem: "That invite is not right or has expired. Ask for a new one.", status: 404 };
    if ((await members(family.id)).length >= MAX_MEMBERS) return { problem: "That family is full.", status: 409 };
    return { family };
  };
  const createFamily = async (name: string) => {
    const family: Family = { id: randomUUID(), name, code: code(8), codeExpires: newExpiry() };
    while (!(await records.put("family", family))) family.code = code(8);
    return family;
  };

  /** Wraps a route that needs a signed-in person. */
  const mine = (run: (user: User, req: Request, res: Response) => Promise<unknown>) => async (req: Request, res: Response) => {
    const user = await current(req);
    if (!user) return void res.status(401).json({ error: "Sign in first." });
    await run(user, req, res);
  };
  const fail = (res: Response, status: number, error: string) => void res.status(status).json({ error });

  app.get("/api/session", async (req, res) => {
    const user = await current(req);
    res.json(user ? await describe(user) : { required: true, signedIn: false, demo: options.demo });
  });

  // What someone holding an invite link sees before signing up: whose family it is, and nothing else.
  app.get("/api/invite/:code", async (req, res) => {
    if (badLinks.full("all")) return fail(res, 429, "Too many tries. Wait 15 minutes, then try again.");
    const found = await invited(String(req.params.code));
    if (!found.family) return badLinks.add("all"), fail(res, found.status, found.problem);
    res.json({ family: found.family.name, by: await ownerName(found.family.id) });
  });

  // One step from nothing to being in a family: start one, or ask to join through an invite.
  app.post("/api/register", json, async (req, res) => {
    const body = Profile.extend({ login: z.string().max(120), password: Password, consent: z.literal(true), familyName: Name.optional(), invite: z.string().max(40).optional() }).parse(req.body);
    const login = cleanLogin(body.login);
    if (!login) return fail(res, 400, "Enter an email address or a mobile number.");
    if (signups.full("all")) return fail(res, 429, "Too many new accounts today. Try again tomorrow.");
    // A bad invite is refused before an account exists, so nobody is left half signed up.
    const found = body.invite ? await invited(body.invite) : null;
    if (found && !found.family) return fail(res, found.status, found.problem);
    signups.add("all");
    const user: User = { id: randomUUID(), login, name: body.name, relation: body.relation, language: body.language, password: await hash(body.password), recovery: "", familyId: "", role: "none", createdAt: new Date().toISOString() };
    if (!(await records.put("user", user))) return fail(res, 409, "An account with this email or number already exists. Sign in instead.");
    if (found?.family) Object.assign(user, { familyId: found.family.id, role: "pending" });
    else if (body.familyName) Object.assign(user, { familyId: (await createFamily(body.familyName)).id, role: "owner" });
    if (user.familyId) await records.put("user", user);
    await startSession(res, user);
    res.json(await describe(user));
  });

  /** Looks the person up and checks one secret, slowing down anyone who guesses. */
  const check = async (res: Response, typed: string, secret: string, field: "password" | "recovery") => {
    const login = cleanLogin(typed) ?? "";
    if (wrongFor.full(login) || wrongAll.full("all")) return void fail(res, 429, "Too many wrong tries. Wait 15 minutes, then try again.");
    const [user] = login ? await records.find<User>("user", "login", login) : [];
    // Hash even when there is no such account, so the reply takes the same time.
    const ok = await matches(secret, user?.[field] || "AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
    if (!user || !ok) {
      wrongFor.add(login);
      wrongAll.add("all");
      return void fail(res, 401, field === "password" ? "That email or number and password do not match." : "That email or number and recovery code do not match.");
    }
    wrongFor.reset(login);
    return user;
  };

  app.post("/api/session", json, async (req, res) => {
    const { login, password } = z.object({ login: z.string().max(120), password: z.string().max(200) }).parse(req.body);
    const user = await check(res, login, password, "password");
    if (!user) return;
    await startSession(res, user);
    res.json(await describe(user));
  });

  app.delete("/api/session", async (req, res) => {
    const id = sessionId(req);
    if (id) await records.del("session", id);
    res.setHeader("Set-Cookie", cookie("", 0));
    res.status(204).end();
  });

  app.post("/api/recover", json, async (req, res) => {
    const body = z.object({ login: z.string().max(120), recoveryCode: z.string().max(60), password: Password }).parse(req.body);
    const user = await check(res, body.login, tidy(body.recoveryCode), "recovery");
    if (!user) return;
    // A recovery code works once. A new one is made from the account page.
    const next = { ...user, password: await hash(body.password), recovery: "" };
    await records.put("user", next);
    await endAllSessions(user.id);
    await startSession(res, next);
    res.json(await describe(next));
  });

  // Optional, from the account page: the way back in if the password is forgotten. Shown once.
  app.post("/api/account/recovery", json, mine(async (user, req, res) => {
    const { password } = z.object({ password: z.string().max(200) }).parse(req.body);
    if (!(await confirms(user, password))) return fail(res, 403, "That password is not right.");
    const recovery = code(16);
    await records.put<User>("user", { ...user, recovery: await hash(recovery) });
    res.json({ recoveryCode: recovery.match(/.{4}/g)!.join("-") });
  }));

  app.patch("/api/account", json, mine(async (user, req, res) => {
    const body = Profile.partial().extend({ password: Password.optional(), current: z.string().max(200).optional() }).strict().parse(req.body);
    const { password, current: old, ...profile } = body;
    const next: User = { ...user, ...profile };
    if (password) {
      if (!old || !(await confirms(user, old))) return fail(res, 403, "Your current password is not right.");
      next.password = await hash(password);
      await endAllSessions(user.id);
      await startSession(res, next);
    }
    await records.put("user", next);
    res.json(await describe(next));
  }));

  /** Removes a person from their family. The last one out takes the family's data with them. */
  const detach = async (user: User) => {
    const { familyId, role } = user;
    await records.put<User>("user", { ...user, familyId: "", role: "none" });
    if (!familyId || role === "pending") return;
    const left = (await members(familyId)).filter((m) => m.role !== "pending");
    if (left.length) return;
    for (const waiting of await members(familyId)) await records.put<User>("user", { ...waiting, familyId: "", role: "none" });
    await families(familyId).clear();
    await records.del("family", familyId);
  };
  /** An owner cannot walk away and leave others without one. */
  const stranded = async (user: User) => user.role === "owner" && (await members(user.familyId)).some((m) => m.id !== user.id && m.role === "member");

  app.delete("/api/account", json, mine(async (user, req, res) => {
    const { password } = z.object({ password: z.string().max(200) }).parse(req.body);
    if (!(await confirms(user, password))) return fail(res, 403, "That password is not right.");
    if (await stranded(user)) return fail(res, 409, "Make someone else the owner first, then delete your account.");
    await detach(user);
    await endAllSessions(user.id);
    await records.del("user", user.id);
    res.setHeader("Set-Cookie", cookie("", 0));
    res.status(204).end();
  }));

  app.get("/api/family", mine(async (user, _req, res) => {
    const family = user.familyId ? await records.get<Family>("family", user.familyId) : null;
    if (!family) return res.json(null);
    if (user.role === "pending") return res.json({ name: family.name, role: "pending", by: await ownerName(family.id) });
    const all = await members(family.id);
    const owner = user.role === "owner";
    res.json({
      name: family.name,
      role: user.role,
      members: all.filter((m) => m.role !== "pending").map(publicUser),
      // Only the owner can invite, so only the owner sees the code and who is waiting.
      ...(owner && {
        code: family.code,
        codeExpires: family.codeExpires,
        // Shown so the owner can tell a relative from a stranger using the same name.
        pending: all.filter((m) => m.role === "pending").map((m) => ({ ...publicUser(m), login: m.login })),
      }),
    });
  }));

  app.post("/api/family", json, mine(async (user, req, res) => {
    const { name } = z.object({ name: Name }).parse(req.body);
    if (user.familyId) return fail(res, 409, "You are already in a family. Leave it first.");
    const family = await createFamily(name);
    const next: User = { ...user, familyId: family.id, role: "owner" };
    await records.put("user", next);
    res.json(await describe(next));
  }));

  app.post("/api/family/join", json, mine(async (user, req, res) => {
    const given = tidy(z.object({ code: z.string().max(40) }).parse(req.body).code);
    if (user.familyId) return fail(res, 409, "You are already in a family. Leave it first.");
    if (joins.full(user.id) || wrongAll.full("all")) return fail(res, 429, "Too many tries. Wait 15 minutes, then try again.");
    joins.add(user.id);
    const { family, problem, status } = await invited(given);
    if (!family) return wrongAll.add("all"), fail(res, status, problem);
    const next: User = { ...user, familyId: family.id, role: "pending" };
    await records.put("user", next);
    res.json(await describe(next));
  }));

  const owned = (run: (user: User, family: Family, req: Request, res: Response) => Promise<unknown>) =>
    mine(async (user, req, res) => {
      const family = user.role === "owner" ? await records.get<Family>("family", user.familyId) : null;
      if (!family) return fail(res, 403, "Only the family owner can do that.");
      await run(user, family, req, res);
    });
  /** A person in the owner's own family: never anyone else's. */
  const relative = async (family: Family, id: string) => {
    const person = await records.get<User>("user", id);
    return person?.familyId === family.id ? person : null;
  };

  app.post("/api/family/code", mine(async (user, req, res) =>
    owned(async (_u, family) => {
      const next = { ...family, code: code(8), codeExpires: newExpiry() };
      while (!(await records.put("family", next))) next.code = code(8);
      res.json({ code: next.code, codeExpires: next.codeExpires });
    })(req, res),
  ));

  app.post("/api/family/requests/:id", json, owned(async (_u, family, req, res) => {
    const { approve } = z.object({ approve: z.boolean() }).parse(req.body);
    const person = await relative(family, String(req.params.id));
    if (person?.role !== "pending") return fail(res, 404, "That request is gone.");
    await records.put<User>("user", approve ? { ...person, role: "member" } : { ...person, familyId: "", role: "none" });
    res.status(204).end();
  }));

  app.post("/api/family/owner/:id", owned(async (user, family, req, res) => {
    const person = await relative(family, String(req.params.id));
    if (person?.role !== "member") return fail(res, 404, "Choose someone already in your family.");
    await records.put<User>("user", { ...person, role: "owner" });
    await records.put<User>("user", { ...user, role: "member" });
    res.status(204).end();
  }));

  // Leaving (your own id) or, for the owner, removing someone.
  app.delete("/api/family/members/:id", mine(async (user, req, res) => {
    const id = String(req.params.id);
    if (id === user.id) {
      if (await stranded(user)) return fail(res, 409, "Make someone else the owner before you leave.");
      await detach(user);
      return res.status(204).end();
    }
    const person = user.role === "owner" ? await records.get<User>("user", id) : null;
    if (!person || person.familyId !== user.familyId) return fail(res, 403, "Only the family owner can do that.");
    await detach(person);
    res.status(204).end();
  }));

  return { current };
}
