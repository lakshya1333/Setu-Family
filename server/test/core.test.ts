import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { chunks, extract } from "../src/extract.js";
import { redact } from "../src/redact.js";
import { fileStore } from "../src/store.js";
import { parseChat } from "../src/whatsapp.js";

const sample = await readFile(new URL("../../samples/sharma-family.txt", import.meta.url), "utf8");

test("parses the Android export, skipping system notices", () => {
  const c = parseChat(sample);
  assert.equal(c.messages.length, 17);
  assert.deepEqual(c.participants, ["Maa", "Rohan", "Papa", "Priya"]);
  assert.equal(c.messages[0].at, "2026-12-18T19:05");
  assert.equal(c.dateOrder, "DMY");
});

test("parses iOS lines, multiline messages and US dates", () => {
  const c = parseChat("\u200e[12/24/26, 9:05:11\u202fAM] Mom: first line\nsecond line\n[12/25/26, 12:00:00 AM] Me: hi");
  assert.equal(c.dateOrder, "MDY");
  assert.equal(c.messages[0].text, "first line\nsecond line");
  assert.equal(c.messages[0].at, "2026-12-24T09:05");
  assert.equal(c.messages[1].at, "2026-12-25T00:00");
});

test("hides secrets but keeps phone numbers and dates", () => {
  assert.equal(redact("OTP 482913 hai").text, "OTP [hidden] hai");
  assert.equal(redact("card 4111 1111 1111 1111").text, "card [hidden]");
  assert.equal(redact("wifi password is Sharma@123").text, "wifi password is [hidden]");
  assert.equal(redact("Call 9876543210 on 28/12/2026").count, 0);
});

test("chunks overlap and cover every message", () => {
  const list = parseChat(sample).messages;
  const parts = chunks(list, 6, 2);
  assert.equal(new Set(parts.flat().map((m) => m.id)).size, list.length);
  assert.equal(parts.at(-1)!.at(-1)!.id, list.at(-1)!.id);
});

test("drops invented evidence and accepts only real later answers", async () => {
  const messages = parseChat(sample).messages;
  const bill = messages.find((m) => m.text.startsWith("Electricity"))!;
  const reply = messages.at(-1)!;
  const found = { summary: "s", suggestedAction: "a", person: "Papa", dueDate: null, confidence: 0.9 };
  const { items, rejected } = await extract(messages, async (system, user) => {
    if (system.startsWith("You check")) {
      const itemId = /itemId: (\S+)/.exec(user)![1];
      return { answers: [{ itemId, messageId: reply.id, quote: "maine WhatsApp pe link bhej diya" }] };
    }
    return { items: [
      { ...found, type: "question", messageId: bill.id, quote: "bill download kaise karte hain" },
      { ...found, type: "promise", messageId: bill.id, quote: "I will pay it tonight" },
      { ...found, type: "question", messageId: "m999", quote: "anything" },
    ] };
  });
  assert.equal(items.length, 1);
  assert.equal(rejected, 2);
  assert.equal(items[0].source.sender, "Papa");
  assert.equal(items[0].status, "done");
  assert.equal(items[0].answer?.sender, "Priya");
});

test("API stores items once, updates them and deletes them", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "setu-"));
  const server = createApp(fileStore(path.join(dir, "items.json")), null).listen(0);
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  const json = (method: string, body?: unknown, headers: Record<string, string> = {}) => ({ method, headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
  const src = { messageId: "m1", sender: "Maa", at: "2026-12-21T10:05", text: "Kab mangwaoge?" };
  const item = { id: "3f0c6a52-6a55-4a53-9a3e-1b2c3d4e5f60", type: "question", summary: "s", suggestedAction: "a", person: "Maa", dueDate: null, confidence: 1, status: "open", quote: "Kab mangwaoge?", source: src, context: [src], answer: null };
  try {
    assert.equal((await (await fetch(`${url}/items`, json("POST", { items: [item] }))).json() as { added: number }).added, 1);
    assert.equal((await (await fetch(`${url}/items`, json("POST", { items: [item] }))).json() as { added: number }).added, 0);
    assert.equal((await fetch(`${url}/items/${item.id}`, json("PATCH", { status: "done" }))).status, 200);
    assert.equal((await fetch(`${url}/items/${item.id}`, json("PATCH", { summary: "x" }))).status, 400);
    assert.equal((await fetch(`${url}/imports/extract`, json("POST", { text: sample }))).status, 503);
    assert.equal((await fetch(`${url}/items`, json("DELETE", undefined, { Origin: "http://evil.example" }))).status, 403);
    assert.equal((await fetch(`${url}/items`, json("DELETE"))).status, 204);
    assert.deepEqual(await (await fetch(`${url}/items`)).json(), []);
  } finally {
    server.close();
  }
});

test("accepts real quotes with a wrong id, prefix or different punctuation", async () => {
  const messages = parseChat(sample).messages;
  const med = messages.find((m) => m.text.startsWith("Beta, dawai"))!;
  const base = { type: "question", summary: "s", suggestedAction: "a", person: "Maa", dueDate: null, confidence: 0.9 };
  const { items, rejected } = await extract(messages, async (system) =>
    system.startsWith("You check")
      ? { answers: [] }
      : { items: [
          { ...base, messageId: "m1", quote: "dawai khatam ho gayi" },
          { ...base, type: "date", messageId: med.id, quote: `[${med.id}] 2026-12-21 10:05 Mon | Maa: Beta dawai khatam ho gayi` },
          { ...base, messageId: med.id, quote: "please send money" },
        ] },
  );
  assert.equal(items.length, 2);
  assert.ok(items.every((i) => i.source.messageId === med.id));
  assert.equal(rejected, 1);
});

test("accepts quotes that start with the sender's name, as Sarvam returns them", async () => {
  const messages = parseChat(sample).messages;
  const bill = messages.find((m) => m.text.startsWith("Bijli"))!;
  const base = { type: "date", summary: "s", suggestedAction: "a", person: "Papa", dueDate: null, confidence: 1 };
  const { items, rejected } = await extract(messages, async (system) =>
    system.startsWith("You check")
      ? { answers: [] }
      : { items: [
          { ...base, messageId: `[${bill.id}]`, quote: `Papa: ${bill.text}` },
          { ...base, messageId: `[${bill.id}]`, quote: "Maa: something never written" },
        ] },
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].quote, bill.text);
  assert.equal(rejected, 1);
});

test("a pledge is a promise, and does not count as an answer", async () => {
  const messages = parseChat(sample).messages;
  const call = messages.find((m) => m.text.startsWith("Sunday ko call karna"))!;
  const pledge = messages.find((m) => m.text.startsWith("Pakka maa"))!;
  const base = { summary: "s", suggestedAction: "a", dueDate: null, confidence: 1 };
  const { items } = await extract(messages, async (system, user) =>
    system.startsWith("You check")
      ? { answers: [{ itemId: /itemId: (\S+)/.exec(user)![1], messageId: pledge.id, quote: pledge.text }] }
      : { items: [
          { ...base, type: "request", person: "Maa", messageId: call.id, quote: call.text },
          { ...base, type: "request", person: "Maa", messageId: pledge.id, quote: pledge.text },
        ] },
  );
  assert.deepEqual(items.map((i) => [i.type, i.person, i.status]), [["request", "Maa", "open"], ["promise", "Rohan", "open"]]);
});

test("recognises ways of saying 'I will'", async () => {
  const { isPledge } = await import("../src/extract.js");
  for (const s of ["order kar dunga", "main cake order karungi", "appointment le leta hu", "मैं संडे को आऊंगी", "कर दूंगा"]) assert.ok(isPledge(s), s);
  for (const s of ["bill kab bharna hai", "photos bhej do na", "doctor ko dikhao"]) assert.ok(!isPledge(s), s);
});

test("asks Sarvam again when a reply is broken JSON, then gives up", async (t) => {
  const { sarvamClient } = await import("../src/sarvam.js");
  let calls = 0;
  let good = 3;
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ choices: [{ message: { content: ++calls >= good ? '{"items":[]}' : '{"items":[{"quote":"a "b" c"}]}' } }] })));
  assert.deepEqual(await sarvamClient("k")("s", "u"), { items: [] });
  assert.equal(calls, 3);
  [calls, good] = [0, 99];
  await assert.rejects(sarvamClient("k")("s", "u"), /incomplete/);
  assert.equal(calls, 3);
});

test("reads a bare or fenced list, as Sarvam sometimes sends one", async () => {
  const { parseJson } = await import("../src/sarvam.js");
  const messages = parseChat(sample).messages;
  const bill = messages.find((m) => m.text.startsWith("Bijli"))!;
  const item = { type: "date", messageId: bill.id, quote: bill.text, summary: "s", suggestedAction: "a", person: "Papa", dueDate: null, confidence: 1 };
  for (const reply of [JSON.stringify([item, item]), "```json\n" + JSON.stringify([item], null, 2) + "\n```", JSON.stringify({ items: [item] }), JSON.stringify(item)]) {
    const { items } = await extract(messages, async (system) => (system.startsWith("You check") ? [] : parseJson(reply)));
    assert.equal(items.length, 1, reply);
  }
  assert.deepEqual(parseJson('Here you go: {"answers":[]}'), { answers: [] });
  assert.deepEqual(parseJson("[]"), []);
});
