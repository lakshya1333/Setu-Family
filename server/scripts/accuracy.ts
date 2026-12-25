// Runs the labelled messages through real Sarvam and writes server/eval/result.md. Uses a few credits.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { CASES as TUNED } from "../eval/cases.js";
import { CASES as FRESH } from "../eval/fresh.js";
import { root } from "../src/env.js";
import { score, toMessages } from "../src/evaluate.js";
import { extract } from "../src/extract.js";
import { redact } from "../src/redact.js";
import { sarvamClient } from "../src/sarvam.js";

// "fresh" messages are never used to tune the prompt, so their score is the one to quote.
const fresh = process.argv.includes("fresh");
const CASES = fresh ? FRESH : TUNED;
const out = fresh ? "result-fresh.md" : "result.md";
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error("No SARVAM_API_KEY. Copy .env.example to .env and paste your key there.");
  process.exit(1);
}

try {
  console.log(`Reading ${CASES.length} test messages with Sarvam. This can take a minute.`);
  const messages = toMessages(CASES).map((m) => ({ ...m, text: redact(m.text).text }));
  const { items, rejected } = await extract(messages, sarvamClient(key, process.env.SARVAM_BASE_URL || undefined, undefined, (reply, sent) => {
    console.log(`\n--- Unreadable reply (${reply.length} characters) ---\n${reply}\n--- to the part starting ---\n${sent.slice(0, 200)}\n---\n`);
  }));
  const s = score(CASES, items);
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}% (${a}/${b})` : "n/a");
  const section = (title: string, rows: string[]) => (rows.length ? `\n## ${title}\n\n${rows.map((r) => `- ${r}`).join("\n")}\n` : "");
  const report = `# Extraction accuracy

Run on ${new Date().toISOString().slice(0, 10)} with sarvam-105b-conversations, on ${CASES.length} invented Hinglish and Hindi messages${fresh ? " that were not used to tune the prompt" : " that the prompt was tuned on"}.

| Measure | Result |
| --- | --- |
| Things to remember that were found | ${pct(s.caught, s.expected)} |
| Listed items that were worth listing | ${pct(s.correct, s.listed)} |
| Found items with the right type | ${pct(s.typed, s.caught)} |
| Found items with the wrong done/open status | ${s.wrongStatus.length} |
| Items rejected for unsupported quotes | ${rejected} |
${section("Missed", s.missed)}${section("Listed but should not be", s.extra)}${section("Wrong type", s.wrongType)}${section("Wrong status", s.wrongStatus)}`;
  await writeFile(path.join(root, "server", "eval", out), report);
  console.log(`\n${report}\nSaved to server/eval/${out}`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
