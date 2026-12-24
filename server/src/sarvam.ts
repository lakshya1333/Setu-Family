export class SarvamError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export type Complete = (system: string, user: string) => Promise<unknown>;

const RETRY = new Set([429, 500, 502, 503, 504]);

function explain(status: number, body: string) {
  if (status === 401 || status === 403) return "Sarvam rejected the API key. Check SARVAM_API_KEY in your .env file.";
  if (status === 402) return "Your Sarvam credits have run out. Add credits, then retry.";
  if (status === 429) return "Sarvam is rate limiting requests. Wait a minute, then retry.";
  return `Sarvam returned an error (${status}). ${body.slice(0, 200)}`;
}

export function parseJson(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end < start) throw new SarvamError("Sarvam did not return a readable result. Retry the import.", 502);
  try {
    return JSON.parse(content.slice(start, end + 1));
  } catch {
    throw new SarvamError("Sarvam returned an incomplete result. Retry the import.", 502);
  }
}

export function sarvamClient(apiKey: string, baseUrl = "https://api.sarvam.ai/v2", model = "sarvam-105b-conversations"): Complete {
  return async (system, user) => {
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            temperature: 0.1,
            max_tokens: 4096,
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
          }),
          signal: AbortSignal.timeout(90_000),
        });
      } catch {
        if (attempt < 2) continue;
        throw new SarvamError("Could not reach Sarvam. Check your internet connection, then retry.", 502);
      }
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string }; finish_reason?: string }[] };
        const choice = data.choices?.[0];
        if (choice?.finish_reason === "length") throw new SarvamError("Sarvam ran out of room on this part of the chat. Import a shorter date range.", 502);
        return parseJson(choice?.message?.content ?? "");
      }
      if (!RETRY.has(res.status) || attempt >= 2) throw new SarvamError(explain(res.status, await res.text()), res.status);
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  };
}
