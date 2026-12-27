import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { fileRecords } from "../src/records.js";
import { sampleStore } from "../src/sample.js";
import { fileStore } from "../src/store.js";

const json = { "Content-Type": "application/json" };
const chat = await readFile(new URL("../../samples/sharma-family.txt", import.meta.url), "utf8");

test("demo visitors see only the sample family and can change nothing", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "setu-"));
  const real = fileStore(path.join(dir, "items.json"));
  await real.putDoc("guide", { id: "3f0c6a52-6a55-4a53-9a3e-1b2c3d4e5f60", title: "Our private guide", body: "private", updatedAt: "" });
  const sent: string[] = [];
  const complete = async (_s: string, user: string) => (sent.push(user), { items: [], found: false });
  const voice = { transcribe: async () => "namaste", speak: async () => "UklGRg==" };
  const guest = { app: createApp(sampleStore(), complete, voice), chat, dailyLimit: 25 };
  const accounts = { records: fileRecords(path.join(dir, "accounts.json")), families: () => real };
  const server = createApp(real, complete, voice, { accounts, guest }).listen(0);
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  const post = (p: string, body: unknown, method = "POST") => fetch(url + p, { method, headers: json, body: JSON.stringify(body) });
  try {
    assert.deepEqual(await (await fetch(`${url}/session`)).json(), { required: true, signedIn: false, demo: true });
    const guides = await (await fetch(`${url}/guides`)).text();
    assert.match(guides, /Sample:/);
    assert.doesNotMatch(guides, /private/);
    assert.deepEqual(await (await fetch(`${url}/items`)).json(), []);

    for (const [p, method] of [["/items", "POST"], ["/items", "DELETE"], ["/ITEMS/", "DELETE"], ["/guides", "POST"], ["/requests", "POST"], ["/items/x", "PATCH"], ["/guides/x", "DELETE"]]) assert.equal((await post(p, {}, method)).status, 403, `${method} ${p}`);
    assert.equal((await real.docs("guide")).length, 1);

    assert.equal((await post("/ask", { question: "TV?", language: "ta-IN" })).status, 200);
    assert.match(sent.at(-1)!, /Tamil script/);
    assert.doesNotMatch(sent.at(-1)!, /private/);
    assert.equal((await post("/ask", { question: "x".repeat(301), language: "hi-IN" })).status, 413);
    const t = await fetch(`${url}/transcribe?language=od-IN`, { method: "POST", headers: { "Content-Type": "audio/webm" }, body: new Uint8Array([1]) });
    assert.equal(((await t.json()) as any).text, "namaste");
    assert.equal((await post("/speak", { text: "namaste", language: "bn-IN" })).status, 200);

    // Whatever a visitor uploads, the sample chat is what gets read.
    const mine = "24/12/26, 9:00 am - Stranger: something of mine";
    const preview = (await (await post("/imports/preview", { text: mine })).json()) as any;
    assert.deepEqual(preview.participants, ["Maa", "Rohan", "Papa", "Priya"]);
    assert.match(await (await post("/imports/extract", { text: mine })).text(), /"type":"result"/);
    assert.ok(sent.every((s) => !s.includes("Stranger")));
    assert.equal((await post("/imports/extract", { text: mine })).status, 200);
    assert.equal((await post("/imports/extract", { text: mine })).status, 429); // 25 a day: two imports and three calls
  } finally {
    server.close();
  }
});
