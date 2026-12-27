import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { createApp } from "../src/app.js";
import { sampleStore } from "../src/sample.js";
import { sarvamTalk, TALK_ROUTE } from "../src/talk.js";

const listen = (server: ReturnType<typeof createServer>) => new Promise<string>((done) => server.listen(0, "127.0.0.1", () => done(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)));

test("a voice call gets a one-time address for the configured agent, never the key, within a daily limit", async () => {
  const asked: { url?: string; key?: unknown }[] = [];
  const sarvam = createServer((req, res) => {
    asked.push({ url: req.url, key: req.headers["x-api-key"] });
    res.end(JSON.stringify({ url: "wss://example.test/call?token=once", reference_id: "r1", extra: "dropped" }));
  });
  const upstream = await listen(sarvam);
  const talk = sarvamTalk("secret-key", { org: "o", workspace: "w", app: "a", dailyLimit: 1 }, `${upstream}/`);
  const app = createServer(createApp(sampleStore(), null, null, {}, null, null, null, talk));
  const base = await listen(app);

  const first = await fetch(`${base}${TALK_ROUTE}?interaction_type=call&app_id=someone-else`);
  assert.deepEqual(await first.json(), { url: "wss://example.test/call?token=once", reference_id: "r1" });
  assert.deepEqual(asked, [{ url: "/orgs/o/workspaces/w/apps/a/url?interaction_type=call", key: "secret-key" }]);

  const second = await fetch(`${base}${TALK_ROUTE}`);
  assert.equal(second.status, 502);
  assert.match((await second.json()).error, /used up/);
  assert.equal(asked.length, 1);

  app.close();
  sarvam.close();
});
