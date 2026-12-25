/** Sarvam Vision (Document AI) and Sarvam Translate. */
import type { Language } from "./languages.js";
import { SarvamError } from "./sarvam.js";

async function send(url: string, apiKey: string, init: RequestInit = {}) {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { "api-subscription-key": apiKey, ...init.headers }, signal: AbortSignal.timeout(60_000) });
  } catch {
    throw new SarvamError("Could not reach Sarvam. Check your internet connection, then try again.", 502);
  }
  if (res.ok) return res.json() as Promise<any>;
  console.error("Sarvam error", res.status, new URL(url).pathname, (await res.text()).slice(0, 300));
  throw new SarvamError(res.status === 402 ? "Sarvam credits have run out." : res.status === 429 ? "Sarvam is busy. Wait a minute." : `Sarvam returned an error (${res.status}).`, res.status);
}

/** The results are blocks of text with layout details; only the text is wanted, in order. */
export function collectText(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) node.forEach((n) => collectText(n, out));
  else if (node && typeof node === "object")
    for (const [key, value] of Object.entries(node)) {
      if (key === "text" && typeof value === "string") out.push(value.trim());
      else collectText(value, out);
    }
  return out.filter(Boolean);
}

/** Splits on line breaks so that no part is over the translator's limit. */
export function pieces(text: string, max = 900): string[] {
  const out: string[] = [""];
  for (const line of text.split("\n").flatMap((l) => l.match(new RegExp(`.{1,${max}}`, "g")) ?? [""])) {
    const joined = out.at(-1) ? `${out.at(-1)}\n${line}` : line;
    if (joined.length <= max) out[out.length - 1] = joined;
    else out.push(line);
  }
  return out;
}

export function sarvamDocuments(apiKey: string, base = "https://api.sarvam.ai", wait = 2000) {
  return {
    async read(image: Uint8Array, mime: string): Promise<string> {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(image)], { type: mime }), mime === "image/png" ? "paper.png" : "paper.jpg");
      form.append("output_format", "json");
      const job = await send(`${base}/doc-ai/v1/job/parse`, apiKey, { method: "POST", body: form });
      const url = `${base}/doc-ai/v1/job/${encodeURIComponent(job.job_id)}`;
      for (let tries = 0; tries < 45; tries++) {
        await new Promise((r) => setTimeout(r, wait));
        const status = String((await send(`${url}/status`, apiKey)).status).toLowerCase();
        if (status === "completed" || status === "partially_completed") return collectText(await send(`${url}/results`, apiKey)).join("\n");
        if (status === "failed" || status === "rejected") throw new SarvamError("Sarvam could not read that picture. Take it again in better light.", 502);
      }
      throw new SarvamError("Reading the picture took too long. Try again.", 504);
    },
    async translate(text: string, from: Language | "auto", to: Language): Promise<string> {
      const out: string[] = [];
      for (const input of pieces(text)) {
        const data = await send(`${base}/translate`, apiKey, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input, source_language_code: from, target_language_code: to, model: "mayura:v1", mode: "modern-colloquial" }),
        });
        if (typeof data.translated_text !== "string") throw new SarvamError("Sarvam returned no translation.", 502);
        out.push(data.translated_text);
      }
      return out.join("\n");
    },
  };
}
export type Documents = ReturnType<typeof sarvamDocuments>;
