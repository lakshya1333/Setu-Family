"use client";
import { Loader2, Trash2, Video } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { VideoMessage } from "../../server/src/types";
import { api, needsSignIn } from "@/lib/api";
import { STRINGS, type Language } from "@/lib/strings";
import { Button, ErrorNote } from "./ui";

type State = { state: "working" | "ready" | "failed"; url?: string };
const MAX_SECONDS = 30;
const MAX_BYTES = 60_000_000;

/** The messages, newest first, each checked until its video is ready. */
function useVideos(enabled = true) {
  const [list, setList] = useState<(VideoMessage & Partial<State>)[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const messages = (await api<VideoMessage[]>("/messages")).slice(-3).reverse();
      const states = await Promise.all(messages.map((m) => api<State>(`/messages/${m.id}`).catch(() => null)));
      // A link that is already playing is kept, so the video does not restart on each check.
      setList((old) => messages.map((m, i) => ({ ...m, ...states[i], url: old.find((o) => o.id === m.id)?.url ?? states[i]?.url })));
      setError("");
      return states.some((s) => s?.state === "working");
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }, []);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    let gone = false;
    const check = async () => {
      const working = await load();
      if (!gone) timer = setTimeout(check, working ? 10_000 : 60_000);
    };
    check();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [load, round, enabled]);
  return { list, error, refresh: () => setRound((r) => r + 1) };
}

const seconds = (file: File) =>
  new Promise<number>((done) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    const finish = (n: number) => {
      URL.revokeObjectURL(video.src);
      done(n);
    };
    video.onloadedmetadata = () => finish(video.duration);
    video.onerror = () => finish(NaN);
    video.src = URL.createObjectURL(file);
  });

/** For the child: record a short video and have it dubbed. */
export function SendVideo() {
  const { list, error, refresh } = useVideos();
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");

  async function send(file?: File) {
    if (!file) return;
    setProblem("");
    if (file.size > MAX_BYTES) return setProblem("That video is over 60 MB. Record a shorter or smaller one.");
    if ((await seconds(file)) > MAX_SECONDS + 1) return setProblem(`Keep the video under ${MAX_SECONDS} seconds.`);
    setSending(true);
    try {
      const res = await fetch(`/api/messages?language=${language}`, { method: "POST", headers: { "Content-Type": file.type || "video/mp4" }, body: file });
      needsSignIn(res, "/messages");
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "The video could not be sent.");
      refresh();
    } catch (e) {
      setProblem((e as Error).message);
    }
    setSending(false);
  }

  return (
    <section className="mb-6 rounded-2xl border border-line p-5">
      <h2 className="font-serif text-2xl">Send a video message</h2>
      <p className="mt-1 text-[15px] text-muted">Speak in any language. Your parent hears it in theirs, in your voice. Up to {MAX_SECONDS} seconds.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-sm" htmlFor="dub-language">Parent&apos;s language</label>
        <select id="dub-language" value={language} onChange={(e) => setLanguage(e.target.value as Language)} className="min-h-11 rounded-lg border border-line bg-white px-3 text-[15px]">
          {(Object.keys(STRINGS) as Language[]).map((c) => <option key={c} value={c}>{STRINGS[c].label}</option>)}
        </select>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-navy px-5 text-sm font-medium text-ivory focus-within:outline-2 focus-within:outline-clay">
          {sending ? <Loader2 size={16} className="animate-spin" /> : <Video size={16} />}{sending ? "Sending" : "Record or choose video"}
          <input type="file" accept="video/mp4,video/quicktime,video/webm" capture="user" disabled={sending} className="sr-only" onChange={(e) => { send(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      <p className="mt-2 text-[13px] text-muted">Your video and voice are sent to Sarvam to be dubbed. It uses paid credits.</p>
      {(problem || error) && <div className="mt-3"><ErrorNote message={problem || error} /></div>}
      {list.map((m) => (
        <div key={m.id} className="mt-4 border-t border-line pt-4">
          <p role="status" className="flex flex-wrap items-center gap-2 text-sm">
            {STRINGS[m.language as Language]?.label}: {m.state === "ready" ? "ready, your parent can watch it" : m.state === "failed" ? "dubbing failed" : "dubbing, this takes a few minutes"}
            <button type="button" aria-label="Remove this message" className="ml-auto grid size-11 place-items-center text-muted" onClick={() => api(`/messages/${m.id}`, "DELETE").then(refresh, (e) => setProblem(e.message))}><Trash2 size={16} /></button>
          </p>
          {m.url && <video controls playsInline preload="metadata" src={m.url} className="mt-2 max-h-72 w-full rounded-xl bg-navy" />}
        </div>
      ))}
    </section>
  );
}

const SEEN = "setu-videos-seen";
const HIDDEN = "setu-videos-hidden";
const stored = (key: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
};

/**
 * The parent's finished videos. Seen and removed are remembered on this phone only,
 * so removing one here never takes it away from the child.
 */
export function useParentVideos(enabled: boolean) {
  const { list } = useVideos(enabled);
  const [seen, setSeen] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    setSeen(stored(SEEN));
    setHidden(stored(HIDDEN));
  }, []);
  const keep = (key: string, ids: string[], set: (ids: string[]) => void) => {
    set(ids);
    try {
      localStorage.setItem(key, JSON.stringify(ids.slice(-50)));
    } catch {
      // A private window: it is forgotten on reload.
    }
  };
  const videos = list.filter((m) => m.url && !hidden.includes(m.id));
  const unseen = videos.filter((m) => !seen.includes(m.id));
  return {
    videos,
    unseen: unseen.length,
    markSeen: () => unseen.length && keep(SEEN, [...seen, ...unseen.map((m) => m.id)], setSeen),
    remove: (id: string) => keep(HIDDEN, [...hidden, id], setHidden),
  };
}

type Words = { childVideo: string; noVideos: string; remove: string; removeSure: string };

/** Removing takes two taps, so a slip of the thumb loses nothing. */
export function ParentVideoList({ videos, remove, t }: { videos: { id: string; url?: string }[]; remove: (id: string) => void; t: Words }) {
  const [asking, setAsking] = useState("");
  if (!videos.length) return <p className="text-muted">{t.noVideos}</p>;
  return (
    <>
      {videos.map((m) => (
        <article key={m.id} className="rounded-3xl bg-cream p-4">
          <p className="mb-3 text-xl font-semibold">{t.childVideo}</p>
          <video controls playsInline preload="metadata" src={m.url} className="max-h-[55dvh] w-full rounded-2xl bg-navy" />
          <button type="button" onClick={() => (asking === m.id ? remove(m.id) : setAsking(m.id))} className={`mt-3 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl px-5 text-lg font-semibold ${asking === m.id ? "bg-[#8f1d14] text-ivory" : "border-2 border-line bg-ivory"}`}>
            <Trash2 size={20} />
            {asking === m.id ? t.removeSure : t.remove}
          </button>
        </article>
      ))}
    </>
  );
}
