"use client";
import { Check, Copy, Loader2, Mic, PenLine, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, needsSignIn } from "@/lib/api";
import { useRecorder } from "@/lib/voice";
import { Button, ErrorNote } from "./ui";

/** Speak instead of typing: Sarvam Dictate returns cleaned-up text. */
export function DictateButton({ onText }: { onText: (text: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recorder = useRecorder(async (audio) => {
    setBusy(true);
    try {
      const res = await fetch("/api/dictate", { method: "POST", headers: { "Content-Type": audio.type || "audio/webm" }, body: audio });
      needsSignIn(res, "/dictate");
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "The recording could not be sent.");
      onText(data.text);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  });
  const toggle = () => {
    if (recorder.recording) return recorder.stop();
    setError("");
    recorder.start().catch(() => setError("The microphone is blocked. Allow it, or type instead."));
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" disabled={busy} onClick={toggle}>
        {busy ? <Loader2 size={15} className="animate-spin" /> : recorder.recording ? <Square size={13} fill="currentColor" /> : <Mic size={15} />}
        {recorder.recording ? "Stop" : "Speak it"}
      </Button>
      {error && <span role="alert" className="text-sm text-clay">{error}</span>}
    </span>
  );
}

/** A starting point from an open-weight model on Sarvam Token Factory. The child edits it. */
export function SuggestButton({ message, onText }: { message: string; onText: (text: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function suggest() {
    setBusy(true);
    setError("");
    try {
      onText((await api<{ draft: string }>("/suggest", "POST", { message: message.slice(0, 300) })).draft);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" disabled={busy} onClick={suggest}>
        {busy ? <Loader2 size={15} className="animate-spin" /> : <PenLine size={15} />}Suggest a reply
      </Button>
      {error && <span role="alert" className="text-sm text-clay">{error}</span>}
    </span>
  );
}

/** Under an open question in the inbox. Setu sends nothing: the child copies the reply into their own chat. */
export function ReplyDraft({ message, open }: { message: string; open?: boolean }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  // Waits a moment so the intro has left and the page can scroll again.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      box.current?.focus({ preventScroll: true });
      box.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 400);
    return () => clearTimeout(timer);
  }, [open]);
  const change = (text: string) => {
    setDraft(text);
    setCopied(false);
  };
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        <SuggestButton message={message} onText={change} />
        <DictateButton onText={(text) => change([draft, text].filter(Boolean).join(" "))} />
      </div>
      {(draft || open) && (
        <>
          <textarea ref={box} placeholder="Type your reply" value={draft} onChange={(e) => change(e.target.value)} rows={3} aria-label="Your reply" className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px]" />
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={!draft} onClick={() => navigator.clipboard.writeText(draft).then(() => setCopied(true), () => setError("Select the text and copy it."))}>
              {copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy reply"}
            </Button>
            <span className="text-[13px] text-muted">Setu does not send it. Paste it into your chat.</span>
          </div>
          {error && <ErrorNote message={error} />}
        </>
      )}
    </div>
  );
}
