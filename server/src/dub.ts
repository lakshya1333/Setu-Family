/**
 * Video messages dubbed into the parent's language, keeping the child's voice (Sarvam Content Studio dubbing API).
 * The request fields come from Sarvam's docs; the two status replies are not fully documented, so they are read loosely.
 */
import { SarvamError } from "./sarvam.js";
import type { Language } from "./languages.js";

export type DubState = { state: "working" | "ready" | "failed"; url?: string };

/** Dubbing spells Odia "or-IN"; speech spells it "od-IN". */
const target = (language: Language) => (language === "od-IN" ? "or-IN" : language);

/** Every object anywhere in a reply. */
const objects = (value: unknown): Record<string, any>[] =>
  value && typeof value === "object" ? [...(Array.isArray(value) ? [] : [value as Record<string, any>]), ...Object.values(value).flatMap(objects)] : [];

/** Signed links are secrets for a day, so their query strings are kept out of the logs. */
const safe = (body: unknown) => JSON.stringify(body).replace(/\?[^"]*/g, "?...").slice(0, 600);

export function sarvamDubbing(apiKey: string, base = "https://api.sarvam.ai") {
  async function call(path: string, method = "GET", body?: object): Promise<any> {
    let res: Response;
    try {
      res = await fetch(`${base}/dubbing/jobs${path}`, { method, body: body && JSON.stringify(body), headers: { "api-subscription-key": apiKey, ...(body && { "Content-Type": "application/json" }) }, signal: AbortSignal.timeout(30_000) });
    } catch {
      throw new SarvamError("Could not reach Sarvam. Check your internet connection, then try again.", 502);
    }
    if (res.ok) return res.json();
    console.error("Sarvam error", res.status, `/dubbing/jobs${path}`, (await res.text()).slice(0, 300));
    throw new SarvamError(res.status === 402 ? "Sarvam credits have run out." : res.status === 429 ? "Sarvam is busy. Wait a minute." : `Sarvam returned an error (${res.status}).`, res.status);
  }

  return {
    /** Creates the job, uploads the video to the signed link, and starts it. */
    async start(video: Uint8Array, mime: string, language: Language): Promise<string> {
      const made = await call("", "POST", { src_lang: "auto", target_langs: [target(language)], export_options: ["video"], voice_cloning: true, num_speakers: 1, editor_flow: false, job_name: "setu-message" });
      const { job_id, upload_url } = made.data ?? made;
      if (!job_id || !upload_url) {
        console.error("Sarvam error: unexpected dubbing reply", safe(made));
        throw new SarvamError("Sarvam did not accept the video. Try again.", 502);
      }
      // No API key on the signed link. Azure storage links also need to be told the blob type.
      const put = await fetch(upload_url, { method: "PUT", body: new Uint8Array(video), headers: { "Content-Type": mime, ...(new URL(upload_url).hostname.endsWith(".blob.core.windows.net") && { "x-ms-blob-type": "BlockBlob" }) }, signal: AbortSignal.timeout(120_000) }).catch(() => null);
      if (!put?.ok) {
        console.error("Sarvam error: dubbing upload", put?.status, put ? (await put.text()).slice(0, 300) : "no reply");
        throw new SarvamError("The video could not be uploaded. Try again.", 502);
      }
      await call(`/${encodeURIComponent(job_id)}/start`, "POST");
      return String(job_id);
    },

    async status(jobId: string): Promise<DubState> {
      const id = encodeURIComponent(jobId);
      const live = await call(`/${id}/live-status`);
      const data = live.data ?? live;
      const state = String(data.job_state ?? data.status ?? "").toLowerCase();
      if (state === "failed" || state === "deleted") {
        console.error("Sarvam error: dubbing job", state, safe(live));
        return { state: "failed" };
      }
      if (state !== "completed" && state !== "partial_failure") return { state: "working" };
      const exports = await call(`/${id}/export-status?limit=100`);
      const video = objects(exports).find((e) => typeof e.download_url === "string" && !e.is_stale && /^(completed)?$/i.test(String(e.status ?? "")) && /video|\.mp4/i.test(`${e.export_type ?? ""} ${e.format ?? ""} ${e.download_url.split("?")[0]}`));
      if (video) return { state: "ready", url: video.download_url };
      console.log("Dubbing finished but no video link yet:", safe(exports));
      return { state: state === "partial_failure" ? "failed" : "working" };
    },
  };
}
export type Dubbing = ReturnType<typeof sarvamDubbing>;
