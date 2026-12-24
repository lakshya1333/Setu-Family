import path from "node:path";
import { createApp } from "./app.js";
import { root } from "./env.js";
import { sarvamClient } from "./sarvam.js";
import { fileStore, postgresStore } from "./store.js";

const { SARVAM_API_KEY, SARVAM_BASE_URL, DATABASE_URL, PORT = "4000" } = process.env;

const store = DATABASE_URL ? await postgresStore(DATABASE_URL) : fileStore(path.join(root, "data", "items.json"));
const complete = SARVAM_API_KEY ? sarvamClient(SARVAM_API_KEY, SARVAM_BASE_URL || undefined) : null;

createApp(store, complete).listen(+PORT, "127.0.0.1", () => {
  console.log(`API on http://localhost:${PORT} | Sarvam: ${complete ? "connected" : "no key"} | storage: ${store.kind}`);
});
