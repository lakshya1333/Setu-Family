import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { fileRecords } from "../src/records.js";
import { sampleStore } from "../src/sample.js";

test("the connector serves only the sample family, without sign-in and read-only", async () => {
  // With accounts on, so every other data route needs a session.
  const app = createApp(sampleStore(), null, null, { accounts: { records: fileRecords("unused.json"), families: () => sampleStore() } });
  const server = app.listen(0);
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  const rpc = (body: object) => fetch(`${url}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", ...body }) });
  try {
    assert.equal((await (await rpc({ id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } })).json()).result.protocolVersion, "2025-03-26");
    assert.equal((await rpc({ method: "notifications/initialized" })).status, 202);
    assert.deepEqual((await (await rpc({ id: 2, method: "tools/list" })).json()).result.tools.map((t: { name: string }) => t.name), ["waiting_messages", "family_guides"]);
    const text = (await (await rpc({ id: 3, method: "tools/call", params: { name: "waiting_messages" } })).json()).result.content[0].text;
    assert.match(text, /^Sample data/);
    assert.match(text, /dawai khatam/);
    assert.ok((await (await rpc({ id: 4, method: "tools/call", params: { name: "delete_everything" } })).json()).error);
    assert.equal((await fetch(`${url}/mcp`)).status, 405);
    assert.equal((await fetch(`${url}/items`)).status, 401);
    // Another site's address is welcome at the connector and nowhere else.
    const from = { Origin: "https://indus.sarvam.ai", "Content-Type": "application/json" };
    assert.equal((await fetch(`${url}/mcp`, { method: "POST", headers: from, body: JSON.stringify({ jsonrpc: "2.0", id: 5, method: "ping" }) })).status, 200);
    assert.equal((await fetch(`${url}/items`, { headers: from })).status, 403);
  } finally {
    server.close();
  }
});
