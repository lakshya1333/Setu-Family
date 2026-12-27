import { afterIntro } from "./intro-gate";
import type { Item } from "./types";

const OFFLINE = "Cannot reach the Setu server. Check your connection, then retry.";

/** A signed-out reply sends the browser to the sign-in page, then back. Someone here for the first time gets the welcome page. */
export function needsSignIn(res: Response, path: string) {
  if (res.status !== 401 || path === "/session" || path === "/recover") return;
  afterIntro((firstVisit) => window.location.assign(firstVisit ? "/register" : `/login?next=${encodeURIComponent(window.location.pathname)}`));
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error(OFFLINE);
  }
  needsSignIn(res, path);
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    if (problem?.noFamily) afterIntro(() => window.location.assign("/family"));
    throw new Error(problem?.error ?? OFFLINE);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export type ExtractEvent =
  | { type: "progress"; step: "reading" | "checking-replies"; done: number; total: number; found: number }
  | { type: "result"; items: Item[]; rejected: number }
  | { type: "error"; error: string };

/** Reads the server's line-by-line progress stream. */
export async function extractChat(text: string, signal: AbortSignal, onEvent: (e: ExtractEvent) => void) {
  const res = await fetch("/api/imports/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal });
  needsSignIn(res, "/imports/extract");
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? OFFLINE);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const l of lines) {
      if (!l) continue;
      const event = JSON.parse(l) as ExtractEvent;
      if (event.type !== "progress") finished = true;
      onEvent(event);
    }
  }
  if (!finished) throw new Error("The connection dropped before the import finished. Retry it.");
}
