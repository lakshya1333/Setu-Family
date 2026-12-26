import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, test } from "node:test";
import { sarvamDubbing } from "../src/dub.js";

let state = "in_progress";
const seen: { line: string; key: unknown; body: string }[] = [];
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    seen.push({ line: `${req.method} ${req.url}`, key: req.headers["api-subscription-key"], body });
    const reply = req.url === "/dubbing/jobs" ? { data: { job_id: "j1", upload_url: `${base}/signed?sig=secret` } }
      : req.url!.endsWith("live-status") ? { status: "success", data: { job_state: state } }
      : req.url!.includes("export-status") ? { data: { exports: [{ export_type: "srt", status: "completed", download_url: "https://x/a.srt" }, { export_type: "video", status: "completed", download_url: "https://x/a.mp4?sig=1" }] } }
      : {};
    res.end(JSON.stringify(reply));
  });
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => server.close());

test("A video is created, uploaded without the key, then started", async () => {
  assert.equal(await sarvamDubbing("k", base).start(new Uint8Array([1, 2]), "video/mp4", "od-IN"), "j1");
  assert.deepEqual(seen.map((s) => s.line), ["POST /dubbing/jobs", "PUT /signed?sig=secret", "POST /dubbing/jobs/j1/start"]);
  assert.deepEqual(JSON.parse(seen[0].body).target_langs, ["or-IN"]);
  assert.equal(seen[1].key, undefined);
});

test("The video link appears only once the job is complete", async () => {
  const dub = sarvamDubbing("k", base);
  assert.deepEqual(await dub.status("j1"), { state: "working" });
  state = "completed";
  assert.deepEqual(await dub.status("j1"), { state: "ready", url: "https://x/a.mp4?sig=1" });
  state = "failed";
  assert.deepEqual(await dub.status("j1"), { state: "failed" });
});
