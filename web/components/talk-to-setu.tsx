"use client";
import { Loader2, PhoneCall, PhoneOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui";

/** Calls end by themselves, so a phone left on the table cannot run up the bill. */
const MAX_CALL_MS = 3 * 60_000;

const WORDS = {
  hi: { start: "Setu से बात करें", about: "तीन कामों में मदद: TV का WiFi, Netflix, बिजली का बिल (sample guides)", note: "आपकी आवाज़ Sarvam को जाती है और call save हो सकती है। कोई password या OTP न बोलें।", connecting: "जोड़ रहे हैं…", talking: "बोलिए, Setu सुन रही है", end: "Call काटें", ended: "Call खत्म हुई", failed: "Call शुरू नहीं हो पाई।", you: "आप" },
  en: { start: "Talk to Setu", about: "Helps with three things: TV WiFi, Netflix, the electricity bill (sample guides)", note: "Your voice goes to Sarvam and the call may be saved. Do not say any password or OTP.", connecting: "Connecting…", talking: "Speak, Setu is listening", end: "End call", ended: "The call has ended", failed: "The call could not start.", you: "You" },
};

type Line = { bot: boolean; text: string };
type Call = { stop: () => Promise<void> };

/** A live voice conversation with the SetuFamily agent built on Sarvam Voice Agents. It speaks Hindi and English. */
export function TalkToSetu({ language, onStart }: { language: string; onStart: () => void }) {
  const hindi = language === "hi-IN";
  const t = hindi ? WORDS.hi : WORDS.en;
  const [available, setAvailable] = useState(false);
  const [state, setState] = useState<"idle" | "connecting" | "talking" | "ended">("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState("");
  const call = useRef<Call | null>(null);
  const timer = useRef(0);
  /** Goes up whenever a call is started or ended, so a slow connection cannot revive an old one. */
  const turn = useRef(0);

  useEffect(() => {
    fetch("/api/health").then((r) => r.json()).then((h) => setAvailable(!!h.talk)).catch(() => {});
    return () => {
      turn.current++;
      clearTimeout(timer.current);
      call.current?.stop().catch(() => {});
    };
  }, []);

  function end(next: "ended" | "idle" = "ended") {
    turn.current++;
    clearTimeout(timer.current);
    const current = call.current;
    call.current = null;
    current?.stop().catch(() => {});
    setState(next);
  }

  async function start() {
    onStart();
    const mine = ++turn.current;
    setError("");
    setLines([]);
    setState("connecting");
    try {
      // Asked for first, so a blocked microphone never starts a paid call.
      (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((track) => track.stop());
      const sdk = await import("@/vendor/sarvam-voice/browser");
      if (mine !== turn.current) return;
      const agent = new sdk.ConversationAgent({
        apiKey: "",
        baseUrl: `${window.location.origin}/api/talk/`,
        config: {
          org_id: "setu",
          workspace_id: "setu",
          app_id: "setu",
          user_identifier: `web-${crypto.randomUUID()}`,
          user_identifier_type: "custom" as never,
          interaction_type: sdk.InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
          initial_language_name: (hindi ? "Hindi" : "English") as never,
        },
        audioInterface: new sdk.BrowserAudioInterface(),
        transcriptCallback: async (m: { role: string; content: string }) => {
          if (mine === turn.current && m.content) setLines((all) => [...all, { bot: m.role === "bot", text: m.content }]);
        },
        endCallback: async () => {
          if (mine === turn.current) end();
        },
      });
      call.current = agent;
      await agent.start();
      const connected = await agent.waitForConnect(15);
      if (mine !== turn.current) return void agent.stop();
      if (!connected) throw new Error(t.failed);
      setState("talking");
      timer.current = window.setTimeout(() => end(), MAX_CALL_MS);
    } catch (e) {
      if (mine !== turn.current) return;
      console.error(e);
      end("idle");
      setError(t.failed);
    }
  }

  if (!available) return null;
  const live = state === "connecting" || state === "talking";

  return (
    <div lang={hindi ? "hi" : "en"} className="mt-3 w-full">
      <button type="button" onClick={start} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-clay px-5 text-lg font-semibold text-ivory">
        <PhoneCall size={22} />{t.start}
      </button>
      <p className="mt-2 text-sm text-muted">{t.about}</p>
      <p className="mt-1 text-sm text-muted">{t.note}</p>
      {error && <p role="alert" className="mt-3 rounded-2xl border border-clay/40 bg-clay/5 px-4 py-3 text-base">{error}</p>}

      {(live || state === "ended") && (
        <div role="dialog" aria-modal="true" aria-label={t.start} className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-ivory p-5 text-left">
          <p role="status" className="flex items-center justify-center gap-3 py-4 text-center text-2xl font-medium">
            {state === "connecting" && <Loader2 className="animate-spin text-clay" />}
            {state === "connecting" ? t.connecting : state === "talking" ? t.talking : t.ended}
          </p>
          <ol aria-live="polite" className="flex flex-1 flex-col-reverse gap-3 overflow-y-auto py-3">
            {[...lines].reverse().map((l, i) => (
              <li key={lines.length - i} className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-xl", l.bot ? "self-start bg-cream" : "self-end bg-navy text-ivory")}>
                <span className="block text-sm opacity-70">{l.bot ? "Setu" : t.you}</span>{l.text}
              </li>
            ))}
          </ol>
          <button type="button" autoFocus onClick={() => (live ? end() : setState("idle"))} className={cn("flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl text-xl font-semibold text-ivory", live ? "bg-[#8f1d14]" : "bg-navy")}>
            {live ? <><PhoneOff />{t.end}</> : hindi ? "वापस" : "Back"}
          </button>
        </div>
      )}
    </div>
  );
}
