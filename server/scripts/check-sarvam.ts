// One real run against Sarvam using the sample chat. Uses a small amount of your credits.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { root } from "../src/env.js";
import { extract } from "../src/extract.js";
import { sarvamClient } from "../src/sarvam.js";
import { parseChat } from "../src/whatsapp.js";

const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error("No SARVAM_API_KEY. Copy .env.example to .env and paste your key there.");
  process.exit(1);
}
const chat = parseChat(await readFile(path.join(root, "samples", "sharma-family.txt"), "utf8"));
try {
  console.log(`Read ${chat.messages.length} messages from the sample chat.`);
  const client = sarvamClient(key, process.env.SARVAM_BASE_URL || undefined);
  const { items, rejected, dropped } = await extract(chat.messages, async (system, user) => {
    const reply = await client(system, user);
    console.log(`\n--- Sarvam replied ---\n${JSON.stringify(reply)}\n`);
    return reply;
  });
  for (const i of items) console.log(`${i.type.padEnd(8)} ${i.status.padEnd(5)} ${i.source.sender}: ${i.quote}`);
  for (const d of dropped) console.log(`\nREJECTED, ${d.reason}:\n${JSON.stringify(d.candidate)}`);
  console.log(`\n${items.length} items found, ${rejected} rejected for unsupported evidence.`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
