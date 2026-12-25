import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { fileStore } from "../src/store.js";

const PASS = "sample-family-2026";
const json = { "Content-Type": "application/json" };

test("nothing is readable without the passcode, and credit use is capped", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "setu-"));
  const voice = { transcribe: async () => "x", speak: async () => "UklGRg==" };
  const server = createApp(fileStore(path.join(dir, "items.json")), null, voice, { passcode: PASS, origin: "https://setu.example", dailyLimit: 2 }).listen(0);
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  const signIn = (passcode: string) => fetch(`${url}/session`, { method: "POST", headers: json, body: JSON.stringify({ passcode }) });
  try {
    for (const p of ["/items", "/guides", "/requests", "/ITEMS", "/items/"]) assert.equal((await fetch(url + p)).status, 401, p);
    assert.equal((await fetch(`${url}/health`)).status, 200);
    assert.equal((await fetch(`${url}/items`, { method: "DELETE" })).status, 401);
    assert.equal((await fetch(`${url}/items`, { headers: { cookie: "setu_session=9999999999999.forged" } })).status, 401);
    assert.equal((await signIn("wrong-passcode")).status, 401);

    const ok = await signIn(PASS);
    const set = ok.headers.get("set-cookie")!;
    assert.match(set, /HttpOnly; SameSite=Lax.*Secure/);
    const cookie = set.split(";")[0];
    assert.equal((await fetch(`${url}/items`, { headers: { cookie } })).status, 200);
    assert.equal((await fetch(`${url}/items`, { headers: { cookie, origin: "https://setu.example" } })).status, 200);
    assert.equal((await fetch(`${url}/items`, { headers: { cookie, origin: "https://other.example" } })).status, 403);

    const speak = () => fetch(`${url}/speak`, { method: "POST", headers: { ...json, cookie }, body: JSON.stringify({ text: "namaste", language: "hi-IN" }) });
    assert.deepEqual([(await speak()).status, (await speak()).status, (await speak()).status], [200, 200, 429]);

    for (let i = 0; i < 19; i++) await signIn("wrong-passcode");
    assert.equal((await signIn(PASS)).status, 429);
  } finally {
    server.close();
  }
});
