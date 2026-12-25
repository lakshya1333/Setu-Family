"use client";
import { strFromU8, unzipSync } from "fflate";
import { FileUp, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { KIND } from "@/components/item-row";
import { Thread } from "@/components/thread";
import { Button, cn, ErrorNote, PageTitle } from "@/components/ui";
import { api, extractChat, type ExtractEvent } from "@/lib/api";
import { DEMO_ME, demoItems } from "@/lib/demo";
import { day } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Item } from "@/lib/types";

type Preview = { total: number; used: number; participants: string[]; from: string; to: string; ambiguousDates: boolean; dateOrder: string; hidden: number };
type Progress = Extract<ExtractEvent, { type: "progress" }>;
type Stage =
  | { name: "choose" }
  | { name: "checking" }
  | { name: "ready"; text: string; file: string; preview: Preview }
  | { name: "working"; progress: Progress | null }
  | { name: "review"; items: Item[]; rejected: number; demo: boolean };

async function readExport(file: File) {
  if (file.size > 20_000_000) throw new Error("That file is over 20 MB. Export the chat without media and try again.");
  if (/\.txt$/i.test(file.name)) return file.text();
  if (/\.zip$/i.test(file.name)) {
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => f.name.toLowerCase().endsWith(".txt") && f.originalSize < 2_000_000 });
    const first = Object.values(files)[0];
    if (first) return strFromU8(first);
  }
  throw new Error("Choose the .txt file or .zip that WhatsApp exported.");
}

export default function ImportPage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ name: "choose" });
  const [error, setError] = useState("");
  const [me, setMe] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [connected, setConnected] = useState<boolean | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [note, setNote] = useState("");
  const [canSignOut, setCanSignOut] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const guest = useSession()?.guest;

  useEffect(() => {
    api<{ sarvam: boolean }>("/health").then((h) => setConnected(h.sarvam)).catch((e) => setError(e.message));
    api<{ required: boolean }>("/session").then((s) => setCanSignOut(s.required)).catch(() => {});
    return () => abort.current?.abort();
  }, []);

  async function choose(file?: File) {
    if (!file) return;
    setError("");
    setNote("");
    setStage({ name: "checking" });
    try {
      const text = await readExport(file);
      const preview = await api<Preview>("/imports/preview", "POST", { text });
      setMe("");
      setStage({ name: "ready", text, file: file.name, preview });
    } catch (e) {
      setError((e as Error).message);
      setStage({ name: "choose" });
    }
  }

  // Demo visitors cannot upload: the server answers with the sample chat whatever is sent.
  async function chooseSample() {
    setError("");
    try {
      const preview = await api<Preview>("/imports/preview", "POST", { text: "sample" });
      setMe("");
      setStage({ name: "ready", text: "sample", file: "Sample family chat", preview });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function run(ready: Extract<Stage, { name: "ready" }>) {
    setError("");
    setStage({ name: "working", progress: null });
    abort.current = new AbortController();
    try {
      await extractChat(ready.text, abort.current.signal, (e) => {
        if (e.type === "progress") setStage({ name: "working", progress: e });
        else if (e.type === "error") throw new Error(e.error);
        else {
          setPicked(new Set(e.items.map((i) => i.id)));
          setStage({ name: "review", items: e.items, rejected: e.rejected, demo: false });
        }
      });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
      setStage(ready);
    }
  }

  function showSample() {
    const items = demoItems();
    setError("");
    setMe(DEMO_ME);
    setPicked(new Set(items.map((i) => i.id)));
    setStage({ name: "review", items, rejected: 0, demo: true });
  }

  async function save(items: Item[]) {
    setBusy(true);
    setError("");
    try {
      await api("/items", "POST", { items: items.filter((i) => picked.has(i.id)).map((i) => ({ ...i, mine: (i.type === "promise" ? i.person : i.source.sender) === me })) });
      router.push("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function deleteAll() {
    try {
      await api("/items", "DELETE");
      setNote("All saved data is deleted.");
    } catch (e) {
      setError((e as Error).message);
    }
    setConfirmDelete(false);
  }

  if (stage.name === "review") {
    const count = (t: Item["type"]) => stage.items.filter((i) => i.type === t && i.status === "open").length;
    const answered = stage.items.filter((i) => i.answer).length;
    const summary = [["question", "unanswered question"], ["promise", "promise"], ["date", "date"], ["request", "request"], ["info", "update"]] as const;
    const n = stage.items.length;
    return (
      <>
        <PageTitle title={n ? `Setu found ${n} ${n === 1 ? "thing" : "things"} worth remembering.` : "Setu found nothing to follow up."}>
          {n ? "Untick anything that is wrong. Only ticked items are saved." : "No questions, promises or dates were found. Try a different or longer chat."}
        </PageTitle>
        {stage.demo && <p className="mb-5 rounded-lg bg-amber/35 px-4 py-3 text-sm">Sample results written by hand. Sarvam did not produce these.</p>}
        {error && <div className="mb-4"><ErrorNote message={error} /></div>}
        <p className="mb-4 flex flex-wrap gap-x-5 text-sm">
          {summary.filter(([t]) => count(t)).map(([t, label]) => <span key={t}><b>{count(t)}</b> {label}{count(t) > 1 ? "s" : ""}</span>)}
          {answered > 0 && <span><b>{answered}</b> already answered</span>}
        </p>
        <ul>
          {stage.items.map((item, index) => (
            <motion.li key={item.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.04 }} className="flex gap-3 border-b border-line py-4 first:border-t">
              <input id={item.id} type="checkbox" className="mt-1 size-5 shrink-0 accent-navy" checked={picked.has(item.id)} onChange={() => setPicked((s) => { const next = new Set(s); if (!next.delete(item.id)) next.add(item.id); return next; })} />
              <div className="min-w-0 flex-1">
                <label htmlFor={item.id} className="block">
                  <span className="block text-[13px] text-muted"><b className="font-semibold text-clay">{KIND[item.type]}</b> from {item.source.sender}, {day(item.source.at)}. {Math.round(item.confidence * 100)}% sure{item.answer ? `. Answered by ${item.answer.sender}` : ""}</span>
                  <span className="mt-1 block text-lg leading-snug font-medium break-words">“{item.quote}”</span>
                  <span className="mt-1 block text-sm text-muted">{item.summary}{item.dueDate ? ` Due ${day(item.dueDate)}.` : ""}</span>
                </label>
                <details className="mt-2 text-sm"><summary className="text-muted">Show in chat</summary><div className="mt-2"><Thread messages={item.answer && !item.context.some((m) => m.messageId === item.answer!.messageId) ? [...item.context, item.answer] : item.context} highlight={item.source.messageId} /></div></details>
              </div>
            </motion.li>
          ))}
        </ul>
        {stage.rejected > 0 && <p className="mt-3 text-sm text-muted">{stage.rejected} suggestion{stage.rejected > 1 ? "s were" : " was"} dropped because the quoted words were not in the chat.</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {n > 0 && !guest && <Button disabled={!picked.size || busy} onClick={() => save(stage.items)}>{busy && <Loader2 size={16} className="animate-spin" />}Save {picked.size} to inbox</Button>}
          <Button variant="ghost" onClick={() => setStage({ name: "choose" })}>Discard and start again</Button>
        </div>
      </>
    );
  }

  const progress = stage.name === "working" ? stage.progress : null;

  return (
    <>
      <PageTitle title="Import a family chat">In WhatsApp, open the chat, choose Export chat and pick Without media. Setu reads that file only. It is not connected to your WhatsApp.</PageTitle>
      {error && <div className="mb-4"><ErrorNote message={error} onRetry={stage.name === "ready" && me ? () => run(stage) : undefined} /></div>}
      {connected === false && <p className="mb-4 rounded-lg bg-amber/35 px-4 py-3 text-sm">Demo mode: no Sarvam key is set, so real chats cannot be read. Add SARVAM_API_KEY to the .env file and restart.</p>}

      <AnimatePresence mode="wait">
        {(stage.name === "choose" || stage.name === "checking") && (
          <motion.div key="choose" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {guest ? (
              <div className="rounded-2xl border border-line p-6">
                <p className="mb-4 max-w-md text-[15px]">Try it on an invented family&apos;s chat. Sarvam reads it live. With the family passcode you can upload your own.</p>
                <Button onClick={chooseSample}>Read the sample family chat</Button>
              </div>
            ) : (
            <label
              htmlFor="file"
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
              className={cn("flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-within:border-clay", dragging ? "border-clay bg-clay/5" : "border-line hover:border-terracotta")}
            >
              {stage.name === "checking" ? <Loader2 className="animate-spin text-clay" /> : <FileUp className="text-clay" />}
              <span className="font-medium">{stage.name === "checking" ? "Checking the file" : "Drop the exported chat here, or choose a file"}</span>
              <span className="text-sm text-muted">.txt or .zip from WhatsApp</span>
              <input id="file" type="file" accept=".txt,.zip" className="sr-only" disabled={stage.name === "checking"} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={showSample}>See sample results</Button>
              {guest ? null : confirmDelete ? (
                <span className="flex flex-wrap items-center gap-2 text-sm sm:ml-auto">Delete all items, guides and questions for good?<Button size="sm" onClick={deleteAll}>Delete all</Button><Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</Button></span>
              ) : (
                <Button variant="danger" className="sm:ml-auto" onClick={() => setConfirmDelete(true)}>Delete saved data</Button>
              )}
            </div>
            {note && <p role="status" className="mt-3 text-sm">{note}</p>}
            {canSignOut && !guest && (
              <Button variant="ghost" size="sm" className="mt-3 -ml-3" onClick={() => api("/session", "DELETE").then(() => window.location.assign("/login")).catch((e) => setError(e.message))}>Sign out of this device</Button>
            )}
          </motion.div>
        )}

        {stage.name === "ready" && (
          <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
            <div className="border-y border-line py-4">
              <p className="font-medium break-all">{stage.file}</p>
              <p className="mt-1 text-sm text-muted">{stage.preview.used} messages, {day(stage.preview.from)} to {day(stage.preview.to)}{stage.preview.total > stage.preview.used ? `. Only the latest ${stage.preview.used} of ${stage.preview.total} will be read` : ""}.</p>
              {stage.preview.hidden > 0 && <p className="mt-1 text-sm">{stage.preview.hidden} passwords, codes or ID numbers will be hidden before anything is sent.</p>}
              {stage.preview.ambiguousDates && <p className="mt-1 text-sm">Dates were read as day/month/year. Check that they look right.</p>}
            </div>
            <fieldset>
              <legend className="mb-3 font-medium">Which one is you?</legend>
              <div className="flex flex-wrap gap-2">
                {stage.preview.participants.map((p) => (
                  <label key={p} className={cn("flex min-h-11 cursor-pointer items-center rounded-lg border px-4 text-sm focus-within:outline-2 focus-within:outline-clay", me === p ? "border-navy bg-navy text-ivory" : "border-line hover:bg-cream")}>
                    <input type="radio" name="me" className="sr-only" checked={me === p} onChange={() => setMe(p)} />{p}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="max-w-xl text-sm leading-relaxed text-muted">When you continue, the messages and sender names are sent to Sarvam to be read. Card, OTP, PIN and password patterns are hidden first, but check that the chat holds nothing you would not share.</p>
            <div className="flex flex-wrap gap-3">
              <Button disabled={!me || connected !== true} onClick={() => run(stage)}>Send to Sarvam and read</Button>
              <Button variant="ghost" onClick={() => setStage({ name: "choose" })}>{guest ? "Back" : "Choose another file"}</Button>
            </div>
          </motion.div>
        )}

        {stage.name === "working" && (
          <motion.div key="working" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-2xl bg-navy p-6 text-ivory" role="status">
            <p className="font-serif text-2xl">{progress?.step === "checking-replies" ? "Checking what was answered later" : "Reading your family chat"}</p>
            <p className="mt-1 text-sm text-ivory/70">{progress ? `Part ${Math.min(progress.done + 1, progress.total)} of ${progress.total}` : "Sending to Sarvam"}</p>
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-ivory/15">
              <motion.div className="h-full bg-amber" initial={{ width: 0 }} animate={{ width: `${progress ? (progress.done / progress.total) * 100 : 0}%` }} />
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm"><Loader2 size={15} className="animate-spin text-amber" />{progress?.found ?? 0} things found so far</p>
            <Button variant="secondary" size="sm" className="mt-5 border-ivory/30 bg-transparent hover:bg-ivory/10" onClick={() => abort.current?.abort()}>Stop</Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
