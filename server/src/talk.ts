/**
 * Starts a call with the SetuFamily voice agent. The server asks Sarvam for a one-time call address using its key;
 * the browser then talks to Sarvam directly and never sees the key.
 */
import { SarvamError } from "./sarvam.js";

/** What the browser SDK requests. Its ids are placeholders: the server decides which agent is called. */
export const TALK_ROUTE = "/api/talk/orgs/setu/workspaces/setu/apps/setu/url";

export type Talk = () => Promise<{ url: string; reference_id: string }>;

const FAILED = "The voice call could not start. Try again in a little while.";

export function sarvamTalk(key: string, agent: { org: string; workspace: string; app: string; dailyLimit?: number }, base = "https://apps.sarvam.ai/api/app-runtime/"): Talk {
  const url = `${base}orgs/${encodeURIComponent(agent.org)}/workspaces/${encodeURIComponent(agent.workspace)}/apps/${encodeURIComponent(agent.app)}/url?interaction_type=call`;
  let day = "";
  let calls = 0;
  return async () => {
    // Calls cost credits, so there is a ceiling for the whole app as well as the per-family one.
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) [day, calls] = [today, 0];
    if (calls >= (agent.dailyLimit ?? 30)) throw new SarvamError("Today's voice calls are used up. They reset at 5:30 am IST.", 429);
    calls++;
    const res = await fetch(url, { headers: { "X-API-Key": key }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
    const data = res?.ok ? ((await res.json().catch(() => null)) as { url?: unknown; reference_id?: unknown } | null) : null;
    if (typeof data?.url !== "string" || typeof data.reference_id !== "string" || data.url.includes(key)) {
      console.error("Voice call could not start:", res ? res.status : "no reply");
      throw new SarvamError(FAILED, 502);
    }
    return { url: data.url, reference_id: data.reference_id };
  };
}
