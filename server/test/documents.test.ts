import assert from "node:assert/strict";
import { test } from "node:test";
import { collectText, pieces, sarvamDocuments } from "../src/documents.js";
import { explainPaper } from "../src/explain.js";

test("reads a picture through create, status and results", async (t) => {
  const seen: string[] = [];
  let polls = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    seen.push(new URL(url).pathname);
    const body = url.endsWith("/parse") ? { job_id: "j1", status: "pending" } : url.endsWith("/status") ? { status: ++polls > 1 ? "completed" : "running" } : { pages: [{ blocks: [{ text: "Total ₹1,240", tag: "p" }, { text: "Due 28/12/2026" }] }] };
    return new Response(JSON.stringify(body));
  });
  assert.equal(await sarvamDocuments("k", "http://s", 1).read(new Uint8Array([1]), "image/jpeg"), "Total ₹1,240\nDue 28/12/2026");
  assert.deepEqual(seen, ["/doc-ai/v1/job/parse", "/doc-ai/v1/job/j1/status", "/doc-ai/v1/job/j1/status", "/doc-ai/v1/job/j1/results"]);
});

test("shows an amount or date only when it is on the paper", async () => {
  const paper = "BESCOM bill\nTotal ₹ 1,240\nDue 28/12/2026";
  const good = await explainPaper(paper, "hi-IN", async () => ({ summary: "बिजली का बिल है।", amount: "₹1,240", due: "28/12/2026" }));
  assert.deepEqual([good!.amount, good!.due], ["₹1,240", "28/12/2026"]);
  const invented = await explainPaper(paper, "hi-IN", async () => [{ summary: "x", amount: "₹9,999", due: "tomorrow" }]);
  assert.deepEqual([invented!.amount, invented!.due], ["", ""]);
  assert.equal(await explainPaper(paper, "hi-IN", async () => ({})), null);
});

test("keeps translation parts within the limit", () => {
  const parts = pieces("a".repeat(2000) + "\nshort", 900);
  assert.ok(parts.every((p) => p.length <= 900));
  assert.equal(parts.join("").replace(/\n/g, "").length, 2005);
  assert.deepEqual(collectText({ a: [{ text: " x " }, { text: "" }] }), ["x"]);
});
