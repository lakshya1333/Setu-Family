import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { answerFromGuides } from "../src/assistant.js";
import { fileStore } from "../src/store.js";

const guide = { id: "g1", title: "TV WiFi", body: "Settings, then Network", updatedAt: "" };

test("answers only when a real guide is named", async () => {
  const ask = (reply: unknown, guides = [guide]) => answerFromGuides("TV?", "en-IN", guides, async () => reply);
  assert.equal((await ask({ found: true, guideId: "g1", answer: "1. Open Settings" })).found, true);
  assert.equal((await ask({ found: true, guideId: "made-up", answer: "1. Guess" })).found, false);
  assert.equal((await ask({ found: false, guideId: "", answer: "" })).found, false);
  assert.equal((await ask({ found: true, guideId: "g1", answer: "x" }, [])).found, false);
});

test("a child's reply becomes a guide, and audio reaches the recogniser", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "setu-"));
  let heard = 0;
  const voice = { transcribe: async (a: Uint8Array) => ((heard = a.length), "TV kaise chalega, OTP 123456"), speak: async () => "UklGRg==" };
  const server = createApp(fileStore(path.join(dir, "items.json")), null, voice).listen(0);
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  const post = async (p: string, body: unknown) => {
    const r = await fetch(url + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { status: r.status, data: (await r.json()) as any };
  };
  try {
    const t = await fetch(`${url}/transcribe?language=hi-IN`, { method: "POST", headers: { "Content-Type": "audio/webm;codecs=opus" }, body: new Uint8Array([1, 2, 3]) });
    assert.equal(((await t.json()) as any).text, "TV kaise chalega, OTP [hidden]");
    assert.equal(heard, 3);
    const asked = await post("/requests", { question: "Gas booking kaise karein?", language: "hi-IN" });
    assert.equal((await post(`/requests/${asked.data.id}/answer`, { answer: "App kholiye" })).data.status, "answered");
    assert.equal((await post(`/requests/${asked.data.id}/answer`, { answer: "again" })).status, 409);
    const guides = (await (await fetch(`${url}/guides`)).json()) as any[];
    assert.equal(guides[0].body, "App kholiye");
    assert.equal((await post("/speak", { text: "namaste", language: "hi-IN" })).data.audio, "UklGRg==");
    assert.equal((await post("/ask", { question: "x", language: "hi-IN" })).status, 503);
    await fetch(`${url}/items`, { method: "DELETE" });
    assert.deepEqual(await (await fetch(`${url}/guides`)).json(), []);
  } finally {
    server.close();
  }
});
