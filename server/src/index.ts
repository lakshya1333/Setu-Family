import { readFile } from "node:fs/promises";
import path from "node:path";
import { createApp } from "./app.js";
import { sarvamDocuments } from "./documents.js";
import { sarvamDubbing } from "./dub.js";
import { root } from "./env.js";
import { sarvamExtras } from "./extras.js";
import { sampleStore } from "./sample.js";
import { sarvamClient } from "./sarvam.js";
import { fileStore, postgresStore } from "./store.js";
import { sarvamVoice } from "./voice.js";

const { SARVAM_API_KEY, SARVAM_BASE_URL, DATABASE_URL, FAMILY_PASSCODE, SARVAM_DAILY_LIMIT, API_PORT = "4000" } = process.env;

const store = DATABASE_URL ? await postgresStore(DATABASE_URL) : fileStore(path.join(root, "data", "items.json"));
const complete = SARVAM_API_KEY ? sarvamClient(SARVAM_API_KEY, SARVAM_BASE_URL || undefined) : null;

const voice = SARVAM_API_KEY ? sarvamVoice(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

const documents = SARVAM_API_KEY ? sarvamDocuments(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

const extras = SARVAM_API_KEY ? sarvamExtras(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

const dubbing = SARVAM_API_KEY ? sarvamDubbing(SARVAM_API_KEY, process.env.SARVAM_SPEECH_URL || undefined) : null;

// Render sets RENDER_EXTERNAL_URL itself; other hosts need APP_ORIGIN.
const origin = (process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL)?.replace(/\/+$/, "");
const deployed = process.argv.includes("--deployed") || !!origin;
if ((deployed || FAMILY_PASSCODE) && (FAMILY_PASSCODE?.length ?? 0) < 8) {
  console.error("Set FAMILY_PASSCODE to at least 8 characters. Setu will not run on a public address without it.");
  process.exit(1);
}

const access = {
  passcode: FAMILY_PASSCODE,
  origin,
  dailyLimit: Number(SARVAM_DAILY_LIMIT) || undefined,
  // PUBLIC_DEMO=on lets visitors try the sample family without the passcode.
  guest:
    FAMILY_PASSCODE && process.env.PUBLIC_DEMO === "on"
      ? { app: createApp(sampleStore(), complete, voice, { origin }, documents, extras), chat: await readFile(path.join(root, "samples", "sharma-family.txt"), "utf8"), dailyLimit: Number(process.env.DEMO_DAILY_LIMIT) || undefined }
      : undefined,
};
createApp(store, complete, voice, access, documents, extras, dubbing).listen(+API_PORT, "127.0.0.1", () => {
  console.log(`API on http://localhost:${API_PORT} | sign-in: ${FAMILY_PASSCODE ? "on" : "off"} | Sarvam: ${complete ? "connected" : "no key"} | storage: ${store.kind}`);
});
