import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import pg from "pg";
import { cleanLogin, type Accounts } from "../src/accounts.js";
import { createApp } from "../src/app.js";
import { fileRecords, postgresRecords } from "../src/records.js";
import { sampleStore } from "../src/sample.js";
import { fileStore, postgresStores } from "../src/store.js";

const item = (quote: string, id: string, mine: boolean) => ({ id, type: "promise", summary: "s", suggestedAction: "a", person: "Maa", dueDate: null, confidence: 0.9, status: "open", quote, source: { messageId: "1", sender: "Rohan", at: "2026-12-20T10:00", text: quote }, context: [], answer: null, mine });

async function scenario(accounts: Accounts, peek: () => Promise<string>) {
  const complete = async () => ({ items: [], found: false });
  const voice = { transcribe: async () => "x", speak: async () => "UklGRg==" };
  const guest = { app: createApp(sampleStore(), complete, voice), chat: "24/12/26, 9:00 am - Maa: hi", dailyLimit: 5 };
  const server = createApp(accounts.families("legacy"), complete, voice, { accounts, origin: "https://setu.example", familyLimit: 3, guest }).listen(0);
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  const person = () => {
    let cookie = "";
    return async (method: string, p: string, body?: unknown, headers: Record<string, string> = {}) => {
      const res = await fetch(url + p, { method, headers: { "Content-Type": "application/json", cookie, ...headers }, body: body ? JSON.stringify(body) : undefined });
      const set = res.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0];
      const text = await res.text();
      return { status: res.status, body: text.startsWith("{") || text.startsWith("[") || text === "null" ? JSON.parse(text) : text, set };
    };
  };
  const signUp = async (api: ReturnType<typeof person>, login: string, name: string) => api("POST", "/register", { login, name, relation: "son", language: "hi-IN", password: "a-long-password", consent: true });
  try {
    const [rohan, maa, stranger, visitor] = [person(), person(), person(), person()];
    const first = await signUp(rohan, "Rohan@Example.com", "Rohan");
    assert.equal(first.status, 200);
    assert.match(first.set!, /HttpOnly; SameSite=Lax.*Secure/);
    assert.equal((await signUp(person(), "rohan@example.com", "Copy")).status, 409);
    assert.equal((await person()("POST", "/register", { login: "a@b.co", name: "A", relation: "son", language: "hi-IN", password: "short", consent: true })).body.error, "Use at least 8 characters for the password.");

    // No family yet: no data.
    assert.equal((await rohan("GET", "/items")).status, 403);
    assert.equal((await rohan("POST", "/family", { name: "Sharma" })).status, 200);
    const invite = (await rohan("GET", "/family")).body.code;
    assert.match(invite, /^[A-Z2-9]{8}$/);
    // The invite link names the family and who shared it, and nothing else.
    assert.deepEqual((await visitor("GET", `/invite/${invite}`)).body, { family: "Sharma", by: "Rohan" });
    assert.equal((await visitor("GET", "/invite/WRONGCOD")).status, 404);
    assert.equal((await rohan("POST", "/items", { items: [item("private promise", "11111111-1111-4111-8111-111111111111", true)] })).body.added, 1);
    await rohan("POST", "/guides", { title: "Our guide", body: "private steps" });

    // Another family sees none of it and can change none of it, even knowing the ids.
    await signUp(stranger, "9876500000", "Stranger");
    await stranger("POST", "/family", { name: "Other" });
    assert.deepEqual((await stranger("GET", "/items")).body, []);
    assert.deepEqual((await stranger("GET", "/guides")).body, []);
    assert.equal((await stranger("PATCH", "/items/11111111-1111-4111-8111-111111111111", { status: "done" })).status, 404);
    const guideId = (await rohan("GET", "/guides")).body[0].id;
    await stranger("DELETE", `/guides/${guideId}`);
    assert.equal((await rohan("GET", "/guides")).body.length, 1);
    await stranger("DELETE", "/items");
    assert.equal((await rohan("GET", "/items")).body.length, 1);
    assert.doesNotMatch(JSON.stringify((await stranger("GET", "/export")).body), /private/);
    // The same chat imported by two families is kept by both.
    assert.equal((await stranger("POST", "/items", { items: [item("private promise", "22222222-2222-4222-8222-222222222222", true)] })).body.added, 1);

    // An invite code only asks. Nothing is visible until the owner approves.
    await signUp(maa, "+91 98765 43210", "Maa");
    assert.equal((await maa("POST", "/family/join", { code: "WRONGCOD" })).status, 404);
    assert.equal((await maa("POST", "/family/join", { code: `${invite.slice(0, 4)}-${invite.slice(4)}`.toLowerCase() })).status, 200);
    assert.equal((await maa("GET", "/items")).status, 403);
    assert.deepEqual((await maa("GET", "/family")).body, { name: "Sharma", role: "pending", by: "Rohan" });
    const [waiting] = (await rohan("GET", "/family")).body.pending;
    assert.equal(waiting.login, "9876543210");
    assert.equal((await stranger("POST", `/family/requests/${waiting.id}`, { approve: true })).status, 404);
    assert.equal((await maa("POST", `/family/requests/${waiting.id}`, { approve: true })).status, 403);
    assert.equal((await rohan("POST", `/family/requests/${waiting.id}`, { approve: true })).status, 204);
    const seen = (await maa("GET", "/items")).body;
    assert.equal(seen[0].mine, false); // Rohan's promise is not Maa's
    assert.equal((await rohan("GET", "/items")).body[0].mine, true);
    assert.equal(seen[0].savedBy, undefined);
    assert.equal((await maa("GET", "/family")).body.code, undefined);
    assert.equal((await maa("DELETE", "/items")).status, 403);
    assert.equal((await stranger("DELETE", `/family/members/${waiting.id}`)).status, 403);

    // A parent's question is marked seen by someone else in the family, never by the asker or a stranger.
    const asked = (await maa("POST", "/requests", { question: "TV?", language: "en-IN" })).body.id;
    const first_ = async () => (await maa("GET", "/requests")).body.find((r: { id: string }) => r.id === asked);
    await maa("POST", "/requests/seen", { ids: [asked] });
    await stranger("POST", "/requests/seen", { ids: [asked] });
    assert.equal((await first_()).seenBy, undefined);
    assert.equal((await rohan("POST", "/requests/seen", { ids: [asked] })).status, 204);
    assert.equal((await first_()).seenBy, "Rohan");
    await rohan("POST", `/requests/${asked}/answer`, { answer: "steps" });
    assert.equal((await first_()).answeredBy, "Rohan");

    // Credits are capped per family.
    const speak = (who: typeof maa) => who("POST", "/speak", { text: "namaste", language: "hi-IN" });
    assert.deepEqual([(await speak(maa)).status, (await speak(rohan)).status, (await speak(maa)).status, (await speak(rohan)).status], [200, 200, 200, 429]);
    assert.equal((await speak(stranger)).status, 200);

    // A visitor gets the sample family only, and no account routes.
    assert.doesNotMatch(JSON.stringify((await visitor("GET", "/guides")).body), /private/);
    for (const [m, p] of [["GET", "/family"], ["POST", "/family"], ["GET", "/export"], ["DELETE", "/items"]]) assert.ok([401, 403].includes((await visitor(m, p, m === "POST" ? { name: "x" } : undefined)).status), p);
    assert.equal((await rohan("GET", "/items", undefined, { origin: "https://other.example" })).status, 403);

    // Nothing secret is stored as typed.
    assert.doesNotMatch(await peek(), /a-long-password/);
    // A recovery code is made only when asked for, with the password.
    assert.equal(first.body.recoveryCode, undefined);
    assert.equal((await rohan("POST", "/account/recovery", { password: "wrong-one" })).status, 403);
    const { recoveryCode } = (await rohan("POST", "/account/recovery", { password: "a-long-password" })).body;
    assert.ok(!(await peek()).includes(recoveryCode.replaceAll("-", "")));

    // One step: start a family, or arrive through an invite. A bad invite creates no account.
    const details = { name: "Dad", relation: "dad", language: "hi-IN", password: "a-long-password", consent: true };
    assert.equal((await person()("POST", "/register", { ...details, login: "dad@example.com", invite: "WRONGCOD" })).status, 404);
    const dad = person();
    assert.equal((await dad("POST", "/register", { ...details, login: "dad@example.com", invite })).body.user.role, "pending");
    assert.equal((await dad("GET", "/items")).status, 403);
    assert.equal((await dad("DELETE", "/account", { password: "a-long-password" })).status, 204);
    const starter = person();
    assert.equal((await starter("POST", "/register", { ...details, login: "starter@example.com", familyName: "Verma" })).body.user.role, "owner");
    assert.deepEqual((await starter("GET", "/items")).body, []);

    // Signing out ends the session on the server.
    const second = person();
    assert.equal((await second("POST", "/session", { login: "98765 43210", password: "a-long-password" })).status, 200);
    assert.equal((await second("DELETE", "/session")).status, 204);
    assert.equal((await second("GET", "/family")).status, 401);

    // A forgotten password: the recovery code works once and ends other sessions.
    const reset = person();
    assert.equal((await reset("POST", "/recover", { login: "rohan@example.com", recoveryCode: "AAAA-AAAA-AAAA-AAAA", password: "another-password" })).status, 401);
    assert.equal((await reset("POST", "/recover", { login: "rohan@example.com", recoveryCode, password: "another-password" })).status, 200);
    assert.equal((await rohan("GET", "/family")).status, 401);
    assert.equal((await person()("POST", "/recover", { login: "rohan@example.com", recoveryCode, password: "third-password" })).status, 401);

    // The owner hands over before leaving, and the last one out takes the data.
    assert.equal((await reset("DELETE", "/account", { password: "another-password" })).status, 409);
    const maaId = (await maa("GET", "/session")).body.user.id;
    assert.equal((await reset("POST", `/family/owner/${maaId}`)).status, 204);
    assert.equal((await reset("DELETE", "/account", { password: "another-password" })).status, 204);
    assert.equal((await maa("GET", "/items")).body.length, 1);
    const familyId = (await accounts.records.find<{ id: string; familyId: string }>("user", "id", maaId))[0].familyId;
    assert.equal((await maa("DELETE", `/family/members/${maaId}`)).status, 204);
    assert.deepEqual(await accounts.families(familyId).list(), []);
    assert.equal(await accounts.records.get("family", familyId), null);

    for (let i = 0; i < 8; i++) await person()("POST", "/session", { login: "9876543210", password: "wrong" });
    assert.equal((await person()("POST", "/session", { login: "9876543210", password: "a-long-password" })).status, 429);
  } finally {
    server.close();
  }
}

test("sign-in names: emails and mobile numbers", () => {
  assert.equal(cleanLogin(" A@B.com "), "a@b.com");
  assert.equal(cleanLogin("+91 98765-43210"), "9876543210");
  assert.equal(cleanLogin("12345"), null);
});

test("families are kept apart (file storage)", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "setu-"));
  const file = path.join(dir, "accounts.json");
  await scenario({ records: fileRecords(file), families: (id) => fileStore(path.join(dir, id, "items.json")) }, () => readFile(file, "utf8"));
});

// Runs when TEST_DATABASE_URL points at an empty, throwaway database.
test("families are kept apart (Postgres)", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
  try {
    const accounts = { records: await postgresRecords(pool), families: await postgresStores(pool) };
    await scenario(accounts, async () => JSON.stringify((await pool.query("select data from accounts")).rows));
  } finally {
    await pool.end();
  }
});
