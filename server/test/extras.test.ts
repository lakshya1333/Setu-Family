import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, test } from "node:test";
import { sarvamExtras } from "../src/extras.js";

let probability = 0.9;
let fail = false;
const seen: { path: string; key: unknown; body: string }[] = [];
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    seen.push({ path: req.url!, key: req.headers["api-subscription-key"], body });
    res.statusCode = fail ? 400 : 200;
    res.end(JSON.stringify(req.url === "/v2/systemone" ? { answers: { scam: { type: "noul", noul: probability } } } : { transcript: "um order it", text: "Order it." }));
  });
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
after(() => server.close());
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

test("Prism warns only when the probability is high, and a failed check does not block", async () => {
  const extras = sarvamExtras("k", base);
  assert.equal(await extras.risky("Share your OTP now"), true);
  assert.deepEqual(JSON.parse(seen.at(-1)!.body).model, "sarvam-prism");
  probability = 0.2;
  assert.equal(await extras.risky("Your electricity bill"), false);
  fail = true;
  assert.equal(await extras.risky("anything"), false);
  fail = false;
});

test("Dictate returns the cleaned text and sends the key from the server", async () => {
  assert.equal(await sarvamExtras("k", base).dictate(new Uint8Array([1]), "audio/webm;codecs=opus"), "Order it.");
  assert.equal(seen.at(-1)!.path, "/v2/dictate");
  assert.equal(seen.at(-1)!.key, "k");
});

test("A reply draft is read from the model's JSON, and nonsense is refused", async () => {
  assert.equal(await sarvamExtras("k", base, async () => ({ draft: " Aaj mangwata hoon. " })).draft("dawai khatam"), "Aaj mangwata hoon.");
  await assert.rejects(sarvamExtras("k", base, async () => ({ nope: 1 })).draft("x"));
});
