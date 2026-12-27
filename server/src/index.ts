import { readFile } from "node:fs/promises";
import pg from "pg";
import type { Accounts } from "./accounts.js";
import path from "node:path";
import { createApp } from "./app.js";
import { sarvamDocuments } from "./documents.js";
import { sarvamDubbing } from "./dub.js";
import { root } from "./env.js";
import { sarvamExtras } from "./extras.js";
import { sampleStore } from "./sample.js";
import { sarvamClient } from "./sarvam.js";
import { sarvamTalk } from "./talk.js";
import { fileRecords, postgresRecords } from "./records.js";
import { fileStore, postgresStores } from "./store.js";
import { sarvamVoice } from "./voice.js";

const { SARVAM_API_KEY, SARVAM_BASE_URL, DATABASE_URL, FAMILY_DAILY_LIMIT, SARVAM_DAILY_LIMIT, SIGNUPS_PER_DAY, API_PORT = "4000" } = process.env;

let accounts: Accounts;
if (DATABASE_URL) {
  const pool = new pg.Pool({ connectionString: DATABASE_URL });
  accounts = { records: await postgresRecords(pool), families: await postgresStores(pool) };
} else {
  const data = path.join(root, "data");
  // Each family gets its own folder. The id is one Setu made, never something typed by a person.
  accounts = { records: fileRecords(path.join(data, "accounts.json")), families: (id) => fileStore(path.join(data, "families", id, "items.json")) };
}
// Only the health check sees this: every data route uses the signed-in family's own store.
const store = accounts.families("legacy");
const complete = SARVAM_API_KEY ? sarvamClient(SARVAM_API_KEY, SARVAM_BASE_URL || undefined) : null;

const voice = SARVAM_API_KEY ? sarvamVoice(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

const documents = SARVAM_API_KEY ? sarvamDocuments(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

const extras = SARVAM_API_KEY ? sarvamExtras(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

const dubbing = SARVAM_API_KEY ? sarvamDubbing(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

// Voice Agents may need its own key, made under Voice Agents → Settings → API Key.
const agentKey = process.env.SARVAM_AGENT_API_KEY || SARVAM_API_KEY;
const talk = agentKey
  ? sarvamTalk(agentKey, {
      org: process.env.SARVAM_AGENT_ORG || "01a2a6cf-c579-74dc-ace7-54fea1c3bd7b",
      workspace: process.env.SARVAM_AGENT_WORKSPACE || "01a2a6cf-c57d-74c1-ad81-91915fe425e0",
      app: process.env.SARVAM_AGENT_ID || "SetuFamily--a3dbb760-a2bc",
      dailyLimit: Number(process.env.TALK_DAILY_LIMIT) || undefined,
    })
  : null;

// Render sets RENDER_EXTERNAL_URL itself; other hosts need APP_ORIGIN.
const origin = (process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL)?.replace(/\/+$/, "");
const deployed = process.argv.includes("--deployed") || !!origin;
if (deployed && !DATABASE_URL) console.warn("No DATABASE_URL: accounts and family data are lost whenever this server restarts.");

const access = {
  accounts,
  origin,
  familyLimit: Number(FAMILY_DAILY_LIMIT) || undefined,
  totalLimit: Number(SARVAM_DAILY_LIMIT) || undefined,
  signupsPerDay: Number(SIGNUPS_PER_DAY) || undefined,
  // PUBLIC_DEMO=on lets visitors try the sample family without an account.
  guest:
    process.env.PUBLIC_DEMO === "on"
      ? { app: createApp(sampleStore(), complete, voice, { origin }, documents, extras, null, talk), chat: await readFile(path.join(root, "samples", "sharma-family.txt"), "utf8"), dailyLimit: Number(process.env.DEMO_DAILY_LIMIT) || undefined }
      : undefined,
};
createApp(store, complete, voice, access, documents, extras, dubbing, talk).listen(+API_PORT, "127.0.0.1", () => {
  console.log(`API on http://localhost:${API_PORT} | demo: ${access.guest ? "on" : "off"} | Sarvam: ${complete ? "connected" : "no key"} | storage: ${DATABASE_URL ? "postgres" : "file"}`);
});
