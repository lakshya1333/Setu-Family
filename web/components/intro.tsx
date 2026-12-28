"use client";
import { Phone, Reply, Volume2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { askReply, introEnded, introStarted } from "@/lib/intro-gate";
import { playIntroSound } from "@/lib/intro-sound";

const SEEN = "setu-intro-seen";
const FORWARDS = [
  "🌹 Good morning ji 🌹", "Forward this to 10 people today", "🙏 सुप्रभात 🙏", "Video (4:12)", "Ye recipe zaroor try karna",
  "🌸 Have a blessed day 🌸", "Must read before deleting!!", "Sticker", "🌅 Shubh prabhat", "Society meeting photos (38)",
  "Haldi ke 21 fayde", "😂😂😂", "🌹 Good morning 🌹", "Joke of the day", "Please share in all groups", "🌺 Jai ho 🌺",
];

// The arch of the bridge, as x/y points along "M8 108C70 4 250 4 312 108", for the message to ride across.
const CURVE = Array.from({ length: 21 }, (_, i) => {
  const t = i / 20, u = 1 - t;
  return { x: u * u * u * 8 + 3 * u * u * t * 70 + 3 * u * t * t * 250 + t * t * t * 312, y: u * u * u * 108 + 12 * u * u * t + 12 * u * t * t + t * t * t * 108 };
});

const SCENES = [["sent", 0], ["buried", 1700], ["missed", 4700], ["bridge", 6500], ["found", 8600]] as const;
type Stage = "off" | (typeof SCENES)[number][0];

/** The unread count of the family group, racing upward while the forwards pile in. */
function Unread({ racing }: { racing: boolean }) {
  const [n, setN] = useState(1);
  useEffect(() => {
    if (!racing) return;
    const timer = setInterval(() => setN((v) => Math.min(247, v + Math.ceil(v / 7))), 90);
    return () => clearInterval(timer);
  }, [racing]);
  return <span className="min-w-12 rounded-full bg-sage px-2.5 py-1 text-center text-sm font-semibold text-navy tabular-nums">{n}</span>;
}

/** The story in ten seconds: a mother's message is buried and missed, then crosses a bridge to you. Plays once; "/?intro" replays it. */
export function Intro() {
  const still = useReducedMotion();
  const timerIds = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [stage, setStage] = useState<Stage>("off");
  // 0 is the silent first showing; each "Play with sound" starts the story again.
  const [run, setRun] = useState(0);
  const stopSound = useRef(() => {});
  useEffect(() => () => stopSound.current(), []);
  useEffect(() => () => introEnded(), []);

  useEffect(() => {
    if (run === 0) {
      try {
        if (!location.search.includes("intro") && localStorage.getItem(SEEN)) return;
      } catch {
        return; // no storage: better no intro than one on every visit
      }
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    }
    introStarted(); // before any server reply can arrive
    const timers = SCENES.map(([scene, at]) => setTimeout(() => setStage(scene), at));
    timerIds.current = timers;
    return () => timers.forEach(clearTimeout);
  }, [run]);

  const close = () => {
    timerIds.current.forEach(clearTimeout);
    stopSound.current();
    try {
      localStorage.setItem(SEEN, "1");
    } catch {}
    setStage("off");
    introEnded();
  };
  useEffect(() => {
    if (stage === "off") return;
    const escape = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.body.style.overflow = "hidden";
    addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", escape);
    };
  }, [stage]);

  const playWithSound = () => {
    stopSound.current();
    stopSound.current = playIntroSound();
    timerIds.current.forEach(clearTimeout);
    setStage("sent");
    setRun((n) => n + 1);
  };

  if (still || stage === "off") return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="What Setu does" className="fixed inset-0 z-50 overflow-hidden bg-navy text-ivory">
      <div key={run} className="h-full">
      <button type="button" autoFocus onClick={close} className="absolute top-4 right-4 z-20 min-h-11 rounded-lg border border-ivory/25 px-4 text-sm">Skip</button>

      {(stage === "sent" || stage === "buried") && (
        <div aria-hidden className="absolute top-16 left-1/2 z-10 flex w-[min(22rem,92vw)] -translate-x-1/2 items-center justify-between rounded-full bg-ivory/10 py-2 pr-2 pl-5 backdrop-blur">
          <p className="font-medium">Family group</p>
          <Unread racing={stage === "buried"} />
        </div>
      )}

      {/* The one that matters, sitting quietly until the pile lands on it. */}
      {(stage === "sent" || stage === "buried") && (
        <motion.div initial={{ opacity: 0, y: 40 }} animate={stage === "buried" ? { opacity: 0.35, y: 110, scale: 0.9 } : { opacity: 1, y: 0 }} transition={{ delay: stage === "buried" ? 1.2 : 0.2, duration: stage === "buried" ? 1.6 : 0.4 }} className="absolute top-[42%] right-0 left-0 mx-auto w-[min(20rem,85vw)]">
          <div className="rounded-2xl rounded-tl-sm bg-ivory p-4 text-navy">
            <p className="text-sm font-semibold text-clay">Maa <span className="font-normal text-muted">9:14 am</span></p>
            <p className="text-lg">Beta, dawai khatam ho gayi</p>
          </div>
        </motion.div>
      )}

      {stage === "missed" && (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="font-serif text-5xl">Nobody saw it.</motion.p>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="text-ivory/70">247 messages came after it.</motion.p>
        </div>
      )}

      <div aria-hidden>
        <AnimatePresence>
          {stage === "buried" &&
            FORWARDS.map((text, i) => (
              <motion.p
                key={text}
                className="absolute w-max max-w-[70vw] rounded-2xl bg-cream px-4 py-3 text-base text-navy shadow-lg shadow-black/30"
                style={{ left: `${4 + ((i * 37) % 46)}%`, top: `${30 + ((i * 23) % 40)}%` }}
                initial={{ y: "-90vh", rotate: ((i % 5) - 2) * 14 }}
                animate={{ y: 0, rotate: ((i % 5) - 2) * 4 }}
                exit={{ x: i % 2 ? "110vw" : "-110vw", rotate: i % 2 ? 40 : -40, transition: { duration: 0.7, delay: i * 0.015 } }}
                transition={{ delay: 0.5 + 2.2 * Math.sqrt(i / FORWARDS.length), type: "spring", stiffness: 180, damping: 20 }}
              >
                {text}
              </motion.p>
            ))}
        </AnimatePresence>
      </div>

      {(stage === "bridge" || stage === "found") && (
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          <svg viewBox="0 0 320 120" fill="none" stroke="currentColor" strokeLinecap="round" className="w-[min(34rem,92vw)] overflow-visible text-amber" aria-hidden>
            <motion.path d="M8 108C70 4 250 4 312 108" strokeWidth="5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
            <motion.path d="M8 108H312M56 56V108M108 34V108M160 30V108M212 34V108M264 56V108" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.3 }} />
            {stage === "bridge" && (
              <motion.g initial={{ x: CURVE[0].x, y: CURVE[0].y, opacity: 0 }} animate={{ x: CURVE.map((p) => p.x), y: CURVE.map((p) => p.y), opacity: 1 }} transition={{ delay: 0.8, duration: 1.2, ease: "easeInOut" }} stroke="none">
                <rect x="-24" y="-30" width="48" height="26" rx="9" className="fill-ivory" />
                <text y="-12" textAnchor="middle" fontSize="13" fontWeight="600" className="fill-clay">Maa</text>
              </motion.g>
            )}
          </svg>
          {stage === "found" && (
            <motion.div initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 140, damping: 16 }} className="mt-8 w-[min(24rem,100%)]">
              <div className="rounded-3xl bg-ivory p-5 text-left text-navy shadow-[0_0_60px_rgba(233,182,107,0.45)]">
                <p className="text-sm font-semibold text-clay">Setu found it. Maa is waiting.</p>
                <p className="mt-1 font-serif text-3xl">“Beta, dawai khatam ho gayi”</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { close(); askReply(); }} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-navy font-semibold text-ivory"><Reply size={18} />Reply</button>
                  <Link href="/call" onClick={close} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-clay font-semibold text-ivory"><Phone size={18} />Call</Link>
                </div>
              </div>
              <p lang="hi" className="mt-6 text-xl text-amber">माँ की बात, चैट में खोए नहीं</p>
              <p className="mt-1 text-ivory/75">No parent&apos;s message gets buried.</p>
            </motion.div>
          )}
        </div>
      )}
      </div>
      {(run === 0 || stage === "found") && (
        <button type="button" onClick={playWithSound} className="absolute bottom-6 left-1/2 z-20 flex min-h-12 w-max -translate-x-1/2 items-center gap-2 rounded-full bg-amber px-6 font-semibold text-navy">
          <Volume2 size={20} />{run === 0 ? "Play with sound" : "Play again"}
        </button>
      )}
    </div>
  );
}
