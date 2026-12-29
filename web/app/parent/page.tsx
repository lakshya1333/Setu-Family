"use client";
import { Camera, Loader2, Mic, Send, ShieldAlert, Square, Video, Volume2, Users } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DemoNote } from "@/components/demo-note";
import { Journey } from "@/components/journey";
import { ParentVideoList, useParentVideos } from "@/components/video-messages";
import { TalkToSetu } from "@/components/talk-to-setu";
import { Mark } from "@/components/shell";
import { cn } from "@/components/ui";
import { api } from "@/lib/api";
import { STRINGS, type Language } from "@/lib/strings";
import { useFamily, type HelpRequest } from "@/lib/use-family";
import { readPaper, type Paper } from "@/lib/paper";
import { useSession } from "@/lib/session";
import { transcribe, useRecorder, useSpeaker } from "@/lib/voice";

type Answer = ({ found: false } | { found: true; answer: string; guide: { title: string } }) & { warning?: boolean };
type Ask =
  | { step: "idle" | "hearing" }
  | { step: "thinking"; question: string }
  | { step: "answer"; question: string; answer: Answer; sent: boolean; requestId?: string };

const big = "flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl px-5 text-lg font-semibold disabled:opacity-50";

/** Impossible to miss: the screen turns red once and a shield drops in. It fades, and never flashes repeatedly. */
const Warning = ({ text }: { text: string }) => (
  <>
    <motion.div aria-hidden initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 1.6, ease: "easeIn" }} className="pointer-events-none fixed inset-0 z-40 bg-[#8f1d14]" />
    <motion.div role="alert" initial={{ scale: 0.85, y: -30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="flex flex-col items-center gap-3 rounded-3xl bg-[#8f1d14] p-6 text-center text-2xl font-semibold text-white">
      <motion.span initial={{ y: -90, rotate: -25 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.15 }}><ShieldAlert size={72} /></motion.span>
      {text}
    </motion.div>
  </>
);

/** Rings that move out from a circle while someone is speaking: the parent, or Setu. */
const Rings = ({ strength = 0 }: { strength?: number }) => (
  <>
    {[0, 1, 2].map((i) => (
      <motion.span key={i} aria-hidden className="pointer-events-none absolute inset-0 rounded-full border-2 border-amber" initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.45 + strength * 0.5, opacity: 0 }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: "easeOut" }} />
    ))}
  </>
);

export default function ParentPage() {
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [tab, setTab] = useState<"ask" | "videos" | "guides" | "mine">("ask");
  const [ask, setAsk] = useState<Ask>({ step: "idle" });
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [paper, setPaper] = useState<"reading" | Paper | null>(null);
  const family = useFamily();
  const speaker = useSpeaker();
  const t = STRINGS[language];
  const session = useSession();
  const guest = session?.guest;
  const videos = useParentVideos(guest === false);
  const hasVideos = videos.videos.length > 0;
  // Opening the videos tab is what marks them as seen.
  useEffect(() => {
    if (tab === "videos") videos.markSeen();
  }, [tab, videos.unseen]); // eslint-disable-line react-hooks/exhaustive-deps
  const preferred = session?.user?.language;

  // A choice made on this device wins; otherwise the language chosen with the account.
  useEffect(() => {
    const saved = localStorage.getItem("setu-language") ?? preferred;
    if (saved && saved in STRINGS) setLanguage(saved as Language);
  }, [preferred]);

  const fail = (e: unknown) => setError((e as Error).message);
  const say = (text: string) => speaker.play(text, language).catch(fail);

  async function submit(question: string) {
    setError("");
    setAsk({ step: "thinking", question });
    try {
      const answer = await api<Answer>("/ask", "POST", { question, language });
      setAsk({ step: "answer", question, answer, sent: false });
      say([answer.warning && STRINGS[language].warning, answer.found ? answer.answer : STRINGS[language].unknown].filter(Boolean).join(" "));
    } catch (e) {
      setAsk({ step: "idle" });
      setTyped(question);
      fail(e);
    }
  }

  const recorder = useRecorder(async (audio) => {
    setAsk({ step: "hearing" });
    try {
      await submit(await transcribe(audio, language));
    } catch (e) {
      setAsk({ step: "idle" });
      fail(e);
    }
  });

  async function mic() {
    if (recorder.recording) return recorder.stop();
    setError("");
    speaker.stop();
    try {
      await recorder.start();
    } catch {
      setError(t.micBlocked);
    }
  }

  async function sendToChild(question: string) {
    setSending(true);
    try {
      const { id } = await api<{ id: string }>("/requests", "POST", { question, language });
      setAsk((a) => (a.step === "answer" ? { ...a, sent: true, requestId: id } : a));
      family.load();
    } catch (e) {
      fail(e);
    }
    setSending(false);
  }

  async function photo(file?: File) {
    if (!file) return;
    setError("");
    speaker.stop();
    setPaper("reading");
    try {
      const read = await readPaper(file, language);
      setPaper(read);
      say([read.warning && t.warning, read.summary, read.amount && `${t.amount}: ${read.amount}`, read.due && `${t.due}: ${read.due}`].filter(Boolean).join(". "));
    } catch (e) {
      setPaper(null);
      fail(e);
    }
  }

  const busy = ask.step === "hearing" || ask.step === "thinking";

  /** The question just sent. The list refreshes every few seconds, so the dot moves, and the reply lands, while they watch. */
  const sent = (request?: HelpRequest) => (
    <>
      <Journey request={request ?? { status: "open" }} t={t} />
      {request?.status === "answered" && (
        <div className="rounded-3xl bg-cream p-5">
          <p className="text-[22px] leading-relaxed whitespace-pre-line">{request.answer}</p>
          <button type="button" className={cn(big, "mt-4 bg-clay text-ivory")} onClick={() => say(request.answer.slice(0, 2500))}><Volume2 />{t.play}</button>
        </div>
      )}
    </>
  );

  return (
    <MotionConfig reducedMotion="user">
    <main lang={language === "od-IN" ? "or" : language.slice(0, 2)} className="mx-auto min-h-dvh max-w-md px-5 pt-5 pb-32 text-lg">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" aria-label="Child dashboard" className="flex items-center gap-2 font-serif text-2xl"><Mark className="w-8 text-clay" />{t.greeting}</Link>
        {session?.signedIn && <Link href="/family" aria-label="Family and account" className="ml-auto grid size-12 shrink-0 place-items-center rounded-xl border border-line"><Users size={20} /></Link>}
        <select aria-label="Language" value={language} disabled={recorder.recording || busy} onChange={(e) => { const code = e.target.value as Language; speaker.stop(); setLanguage(code); setAsk({ step: "idle" }); localStorage.setItem("setu-language", code); }} className="min-h-12 rounded-xl border border-line bg-cream px-3 text-lg">
          {(Object.keys(STRINGS) as Language[]).map((code) => <option key={code} value={code}>{STRINGS[code].label}</option>)}
        </select>
      </header>

      {guest && <DemoNote />}

      {error && <p role="alert" className="mt-5 rounded-2xl border border-clay/40 bg-clay/5 px-4 py-3 text-base">{error}</p>}

      {tab === "ask" && ask.step !== "answer" && !paper && (
        <section className="flex flex-col items-center pt-4 text-center sm:pt-10">
          {videos.unseen > 0 && !busy && !recorder.recording && (
            <button type="button" onClick={() => { speaker.stop(); setTab("videos"); }} className={cn(big, "mb-5 bg-amber/45 text-navy")}>
              <Video size={22} />{t.newVideo}
            </button>
          )}
          <div className="relative">
            {recorder.recording && <Rings strength={recorder.levels.at(-1)} />}
            <motion.button type="button" onClick={mic} disabled={busy} aria-label={recorder.recording ? t.stop : t.tap} whileTap={{ scale: 0.95 }} animate={{ boxShadow: `0 0 0 ${recorder.recording ? 10 + (recorder.levels.at(-1) ?? 0) * 34 : 0}px rgba(233,182,107,0.4)` }} className={cn("relative grid size-40 place-items-center sm:size-48 rounded-full text-ivory", recorder.recording ? "bg-clay" : "bg-navy")}>
              {busy ? <Loader2 size={60} className="animate-spin" /> : recorder.recording ? <Square size={52} fill="currentColor" /> : <Mic size={72} />}
            </motion.button>
          </div>
          <div aria-hidden className="mt-4 flex h-10 items-center gap-1 sm:mt-8">
            {recorder.levels.map((l, i) => <span key={i} className={cn("w-1.5 rounded-full", recorder.recording ? "bg-clay" : "bg-line")} style={{ height: `${6 + l * 34}px` }} />)}
          </div>
          <p role="status" className="mt-4 text-2xl font-medium text-balance">{recorder.recording ? t.listening : ask.step === "hearing" ? t.hearing : ask.step === "thinking" ? t.thinking : t.tap}</p>
          {ask.step === "thinking" && <p className="mt-3 text-muted">“{ask.question}”</p>}
          {!busy && !recorder.recording && (
            <form className="mt-5 flex w-full gap-2 sm:mt-10" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { submit(typed.trim()); setTyped(""); } }}>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={500} aria-label={t.type} placeholder={t.type} className="min-h-14 min-w-0 flex-1 rounded-2xl border border-line bg-white px-4" />
              <button type="submit" aria-label={t.send} className="grid min-h-14 w-14 place-items-center rounded-2xl bg-navy text-ivory"><Send /></button>
            </form>
          )}
          {!busy && !recorder.recording && <TalkToSetu language={language} onStart={() => speaker.stop()} />}
          {!busy && !recorder.recording && (
            <label className={cn(big, "mt-3 cursor-pointer border-2 border-line focus-within:outline-2 focus-within:outline-clay")}>
              <Camera size={22} />{t.readPaper}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          )}
        </section>
      )}

      {tab === "ask" && ask.step === "answer" && (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 pt-7">
          <p className="text-base text-muted">{t.youAsked}<span className="mt-1 block text-xl text-navy">“{ask.question}”</span></p>
          {ask.answer.warning && <Warning text={t.warning} />}
          {speaker.state === "playing" && (
            <div aria-hidden className="relative mx-auto my-8 size-24">
              <Rings />
              <motion.div animate={{ scale: [1, 1.12, 0.96, 1.08, 1] }} transition={{ duration: 1.4, repeat: Infinity }} className="grid size-24 place-items-center rounded-full bg-navy text-amber shadow-[0_0_45px_rgba(233,182,107,0.7)]"><Volume2 size={40} /></motion.div>
            </div>
          )}
          <div className="rounded-3xl bg-cream p-5">
            {ask.answer.found ? (
              <>
                <p className="text-[22px] leading-relaxed whitespace-pre-line">{ask.answer.answer}</p>
                <p className="mt-4 text-base text-muted">{t.from}: {ask.answer.guide.title}</p>
              </>
            ) : (
              <p className="text-2xl">{ask.sent && !guest ? t.sent : t.unknown}</p>
            )}
          </div>
          {ask.sent && ask.requestId && sent(family.data?.requests.find((r) => r.id === ask.requestId))}
          {ask.sent && guest && (
            <div role="status" className="rounded-3xl border-2 border-dashed border-amber p-4">
              <p lang={language === "hi-IN" ? "hi" : "en"} className="text-lg">
                {language === "hi-IN" ? "डेमो: असल में कुछ नहीं भेजा गया। अपने परिवार के साथ सवाल बच्चे को जाता है, और ऐसा दिखता है:" : "Demo: nothing was actually sent. With your own family, the question goes to your child and looks like this:"}
              </p>
              <Journey request={{ status: "open" }} t={t} />
            </div>
          )}
          {ask.answer.found && (
            <button type="button" className={cn(big, "bg-clay text-ivory")} disabled={speaker.state === "loading"} onClick={() => (speaker.state === "playing" ? speaker.stop() : say((ask.answer as { answer: string }).answer))}>
              {speaker.state === "loading" ? <Loader2 className="animate-spin" /> : speaker.state === "playing" ? <Square fill="currentColor" size={18} /> : <Volume2 />}
              {speaker.state === "playing" ? t.stop : t.play}
            </button>
          )}
          {!ask.sent && (
            <button type="button" disabled={sending} className={cn(big, ask.answer.found ? "border-2 border-line" : "bg-clay text-ivory")} onClick={() => (guest ? setAsk({ ...ask, sent: true }) : sendToChild(ask.question))}>
              <Send size={20} />{t.askChild}
            </button>
          )}
          <button type="button" className={cn(big, "bg-navy text-ivory")} onClick={() => { speaker.stop(); setError(""); setAsk({ step: "idle" }); }}><Mic />{t.again}</button>
        </motion.section>
      )}

      {tab === "ask" && paper && (
        <section className="space-y-5 pt-7">
          {paper === "reading" ? (
            <div role="status" className="flex flex-col items-center gap-5 pt-14 text-center text-2xl"><Loader2 size={56} className="animate-spin text-clay" />{t.reading}</div>
          ) : (
            <>
              {paper.warning && <Warning text={t.warning} />}
              <div className="rounded-3xl bg-cream p-5">
                <p className="text-[22px] leading-relaxed">{paper.summary}</p>
                {paper.amount && <p className="mt-4 text-base text-muted">{t.amount}<span className="block text-3xl font-semibold text-navy">{paper.amount}</span></p>}
                {paper.due && <p className="mt-3 text-base text-muted">{t.due}<span className="block text-3xl font-semibold text-navy">{paper.due}</span></p>}
              </div>
              <button type="button" className={cn(big, "bg-clay text-ivory")} onClick={() => (speaker.state === "playing" ? speaker.stop() : say([paper.warning && t.warning, paper.summary, paper.amount, paper.due].filter(Boolean).join(". ")))}>
                {speaker.state === "playing" ? <Square fill="currentColor" size={18} /> : <Volume2 />}{speaker.state === "playing" ? t.stop : t.play}
              </button>
              <button type="button" className={cn(big, "bg-navy text-ivory")} onClick={() => { speaker.stop(); setPaper(null); }}><Mic />{t.again}</button>
            </>
          )}
        </section>
      )}

      {tab === "videos" && (
        <section className="space-y-5 pt-7">
          <ParentVideoList videos={videos.videos} remove={videos.remove} t={t} />
        </section>
      )}

      {tab === "guides" && (
        <section className="space-y-3 pt-7">
          {family.data && !family.data.guides.length && <p className="text-muted">{t.noGuides}</p>}
          {family.data?.guides.map((g) => (
            <details key={g.id} className="rounded-2xl bg-cream px-5 py-4">
              <summary className="min-h-9 text-xl font-medium">{g.title}</summary>
              <p className="mt-3 text-xl leading-relaxed whitespace-pre-line">{g.body}</p>
              <button type="button" className={cn(big, "mt-4 bg-navy text-ivory")} onClick={() => say(`${g.title}. ${g.body}`.slice(0, 2500))}><Volume2 />{t.play}</button>
            </details>
          ))}
        </section>
      )}

      {tab === "mine" && (
        <section className="pt-7">
          {family.data && !family.data.requests.length && <p className="text-muted">{t.noRequests}</p>}
          {guest && (
            <article className="py-5">
              <p lang="en" className="mb-2 inline-block rounded bg-amber/35 px-2 text-sm">Sample</p>
              <p className="text-xl">“TV mein WiFi kaise lagate hain?”</p>
              <Journey request={{ status: "open", seenBy: "Rohan" }} t={t} />
            </article>
          )}
          {[...(family.data?.requests ?? [])].reverse().map((r) => (
            <article key={r.id} className="border-b border-line py-5">
              <p className="text-xl">“{r.question}”</p>
              <Journey request={r} t={t} />
              {r.answer && (
                <>
                  <p className="mt-3 rounded-2xl bg-cream p-4 whitespace-pre-line">{r.answer}</p>
                  <button type="button" className={cn(big, "mt-3 border-2 border-line")} onClick={() => say(r.answer.slice(0, 2500))}><Volume2 />{t.play}</button>
                </>
              )}
            </article>
          ))}
        </section>
      )}
      {family.error && tab !== "ask" && <p role="alert" className="mt-4 text-base">{family.error}</p>}

      <nav className="fixed inset-x-0 bottom-0 mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-2 border-t border-line bg-ivory p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
        {(["ask", ...(hasVideos || tab === "videos" ? (["videos"] as const) : []), "guides", "mine"] as const).map((id) => (
          <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => { speaker.stop(); setTab(id); }} className={cn("relative min-h-14 rounded-2xl px-1 font-semibold", hasVideos ? "text-sm" : "text-base", tab === id ? "bg-navy text-ivory" : "text-muted")}>
            {t[id]}
            {id === "videos" && videos.unseen > 0 && <span aria-hidden className="absolute top-2 right-2 size-2.5 rounded-full bg-clay" />}
          </button>
        ))}
      </nav>
    </main>
    </MotionConfig>
  );
}
