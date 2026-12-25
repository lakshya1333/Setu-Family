import { SarvamError } from "./sarvam.js";
import type { Language } from "./languages.js";

export type Voice = {
  transcribe(audio: Uint8Array, mime: string, language: Language): Promise<string>;
  /** Returns base64 WAV. */
  speak(text: string, language: Language): Promise<string>;
};

async function call(url: string, init: RequestInit) {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
  } catch {
    throw new SarvamError("Could not reach Sarvam. Check your internet connection, then try again.", 502);
  }
  if (res.ok) return res.json() as Promise<any>;
  console.error("Sarvam speech error", res.status, (await res.text()).slice(0, 300));
  const why = res.status === 403 || res.status === 401 ? "Sarvam rejected the API key." : res.status === 402 ? "Sarvam credits have run out." : res.status === 429 ? "Sarvam is busy. Wait a minute." : `Sarvam returned an error (${res.status}).`;
  throw new SarvamError(why, res.status);
}

export function sarvamVoice(apiKey: string, base = "https://api.sarvam.ai"): Voice {
  const key = { "api-subscription-key": apiKey };
  const spoken = new Map<string, string>(); // replaying an answer should not cost credits twice
  return {
    async transcribe(audio, mime, language) {
      const ext = mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm";
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(audio)], { type: mime.split(";")[0] }), `question.${ext}`);
      form.append("model", "saaras:v4");
      form.append("mode", "transcribe");
      form.append("language_code", language);
      const data = await call(`${base}/speech-to-text`, { method: "POST", headers: key, body: form });
      return String(data.transcript ?? "").trim();
    },
    async speak(text, language) {
      const id = `${language}|${text}`;
      const cached = spoken.get(id);
      if (cached) return cached;
      const data = await call(`${base}/text-to-speech`, {
        method: "POST",
        headers: { ...key, "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 2500), language_code: language, model: "bulbul:v3", speaker: "priya", pace: 0.9 }),
      });
      const audio = data.audios?.[0];
      if (!audio) throw new SarvamError("Sarvam returned no audio.", 502);
      if (spoken.size >= 50) spoken.delete(spoken.keys().next().value!);
      spoken.set(id, audio);
      return audio;
    },
  };
}
