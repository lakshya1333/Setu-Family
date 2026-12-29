"use client";
import { Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useFamily } from "@/lib/use-family";
import { useSession } from "@/lib/session";
import { useSeen } from "@/lib/use-seen";
import type { Item } from "@/lib/types";
import { ReplyDraft } from "./reply-draft";
import { Button, cn } from "./ui";

type Waiting = { id: string; who: string; text: string; since: string; item?: Item };
const SHOWN = 4;
const daysSince = (at: string) => Math.max(0, Math.floor((Date.now() - new Date(at).getTime()) / 86_400_000));
const age = (days: number) => (days === 0 ? "today" : days === 1 ? "1 day" : `${days} days`);

/**
 * Everyone still waiting for an answer, sinking under the bridge: the longer the wait, the deeper and fainter.
 * Answering one lifts it out of the water and across.
 */
export function WaitingBridge({ items, onPatch }: { items: Item[]; onPatch: (id: string, patch: { status: "done" }) => void }) {
  const { data } = useFamily();
  const me = useSession()?.user?.id;
  const still = useReducedMotion();
  const [chosen, setChosen] = useState("");
  const [lifting, setLifting] = useState(false);
  const water = useRef<HTMLElement>(null);

  /** Brings the water into view first, so the message is seen coming up. */
  const answered = (id: string) => {
    setLifting(true);
    water.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    setTimeout(() => {
      onPatch(id, { status: "done" });
      setLifting(false);
    }, still ? 0 : 600);
  };

  const waiting: Waiting[] = [
    ...items
      .filter((i) => i.status === "open" && !i.mine && (i.type === "question" || i.type === "request"))
      .map((i) => ({ id: i.id, who: i.source.sender, text: i.quote, since: i.source.at, item: i })),
    // What a parent asked from their own screen and nobody has answered.
    ...(data?.requests ?? []).filter((r) => r.status === "open" && r.fromId !== me).map((r) => ({ id: r.id, who: r.from || "Family", text: r.question, since: r.createdAt })),
  ].sort((a, b) => a.since.localeCompare(b.since)); // longest wait first

  const shown = waiting.slice(0, SHOWN);
  const current = shown.find((w) => w.id === chosen) ?? shown[0];
  // Only a question whose words are on screen counts as seen.
  useSeen(current && !current.item ? [current.id] : []);

  // A family with nothing saved yet has nothing to show: the import card below is its first step.
  if (!items.length && !waiting.length) return null;

  return (
    <section ref={water} aria-label="Waiting for an answer" className="mb-8 scroll-mt-4">
      <div className="relative overflow-hidden rounded-3xl bg-navy text-ivory">
        <svg viewBox="0 0 320 72" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeLinecap="round" className="block h-20 w-full text-amber" aria-hidden>
          <path d="M6 64C70 2 250 2 314 64" strokeWidth="3" />
          <path d="M0 64H320M58 31V64M110 19V64M160 17V64M210 19V64M262 31V64" strokeWidth="1.5" />
        </svg>
        <div className="relative h-52 bg-linear-to-b from-[#26365c] to-[#0d1120]">
          {!waiting.length && <p className="grid h-full place-items-center px-8 text-center font-serif text-2xl text-sage">Nothing is sinking. Everyone has an answer.</p>}
          <AnimatePresence>
            {shown.map((w, n) => {
              const days = daysSince(w.since);
              const depth = Math.min(days, 7) / 7;
              return (
                <motion.div
                  key={w.id}
                  className="absolute top-0 flex flex-col items-center"
                  style={{ width: `${100 / SHOWN}%` }}
                  initial={{ left: `${((n + (SHOWN - shown.length) / 2) * 100) / SHOWN}%`, opacity: 0 }}
                  animate={{ left: `${((n + (SHOWN - shown.length) / 2) * 100) / SHOWN}%`, opacity: 1 }}
                  // Up out of the water, over the arch and gone.
                  exit={still ? { opacity: 0 } : { y: [0, -150, -175], x: [0, 30, 260], scale: [1, 1.15, 0.6], opacity: [1, 1, 0], transition: { duration: 1.3, ease: "easeInOut" } }}
                >
                  <motion.span aria-hidden className="w-px bg-ivory/25" initial={{ height: 0 }} animate={{ height: 6 + depth * 84 }} transition={{ duration: still ? 0 : 1.4, ease: "easeOut" }} />
                  <motion.button
                    type="button"
                    aria-pressed={w === current}
                    onClick={() => setChosen(w.id)}
                    className="flex flex-col items-center gap-1"
                    animate={still ? {} : { y: [0, 5, 0] }}
                    transition={{ duration: 3 + n * 0.4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <span style={{ opacity: 1 - depth * 0.4 }} className={cn("grid size-14 place-items-center rounded-full bg-ivory font-serif text-2xl text-navy", w === current && "ring-4 ring-amber")}>{w.who.slice(0, 1).toUpperCase()}</span>
                    <span className="max-w-20 truncate text-[13px] font-medium">{w.who}</span>
                    <span className="text-xs text-amber">{age(days)}</span>
                  </motion.button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {waiting.length > SHOWN && <p className="absolute right-3 bottom-2 text-xs text-ivory/70">+{waiting.length - SHOWN} more below</p>}
        </div>
      </div>

      {current && (
        <motion.div key={current.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl bg-cream p-4">
          <p className="text-sm text-muted">{current.who} has been waiting {daysSince(current.since) ? age(daysSince(current.since)) : "since today"}{current.item?.demo && " (sample)"}</p>
          <p className="mt-1 text-xl leading-snug font-medium break-words">“{current.text}”</p>
          {current.item ? (
            <>
              <ReplyDraft message={current.text} />
              <Button className="mt-3" disabled={lifting} onClick={() => answered(current.id)}><Check size={16} />I have answered</Button>
            </>
          ) : (
            <Link href="/guides" className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-navy px-4 text-sm font-medium text-ivory">Answer {current.who}</Link>
          )}
        </motion.div>
      )}
    </section>
  );
}
