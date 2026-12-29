import assert from "node:assert/strict";
import { test } from "node:test";
import { extract } from "../src/extract.js";

test("words listed as both a question and a request are kept once, as a question", async () => {
  const messages = [{ id: "m1", sender: "Maa", at: "2026-12-22T18:45", text: "TV mein WiFi kaise lagate hain?", media: false }];
  const entry = { messageId: "m1", quote: "TV mein WiFi kaise lagate hain", summary: "Maa needs help.", suggestedAction: "Call her.", person: "Maa", dueDate: null, confidence: 0.9 };
  const { items } = await extract(messages, async () => ({ items: [{ ...entry, type: "request" }, { ...entry, type: "question" }], answers: [] }));
  assert.deepEqual(items.map((i) => i.type), ["question"]);
});
