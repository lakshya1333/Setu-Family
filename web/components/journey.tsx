"use client";
import { motion, MotionConfig } from "motion/react";
import type { HelpRequest } from "@/lib/use-family";
import type { Strings } from "@/lib/strings";

// The three places on the arch a question can be.
const STOPS = [{ x: 30, y: 62 }, { x: 160, y: 22 }, { x: 290, y: 62 }];

/** For a parent: where their question has got to, told with a picture before words. */
export function Journey({ request, t }: { request: Pick<HelpRequest, "status" | "seenBy" | "answeredBy">; t: Strings }) {
  const at = request.status === "answered" ? 2 : request.seenBy ? 1 : 0;
  const names = ["", request.seenBy ?? "", request.answeredBy ?? ""];
  const labels = [t.journeySent, t.journeySeen, t.journeyAnswered];
  return (
    <MotionConfig reducedMotion="user">
      <div role="img" aria-label={[labels[at], names[at]].filter(Boolean).join(", ")} className="mt-2">
        <svg viewBox="0 0 320 76" fill="none" strokeLinecap="round" className="w-full overflow-visible" aria-hidden>
          <path d="M30 62C70 8 250 8 290 62" className="stroke-line" strokeWidth="5" />
          <motion.path d="M30 62C70 8 250 8 290 62" className="stroke-amber" strokeWidth="5" initial={{ pathLength: 0 }} animate={{ pathLength: at / 2 }} transition={{ duration: 1.2, ease: "easeInOut" }} />
          {STOPS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r="7" className={i <= at ? "fill-amber" : "fill-line"} />)}
          <motion.circle r="12" className="fill-clay" initial={{ cx: STOPS[0].x, cy: STOPS[0].y }} animate={{ cx: at === 2 ? [30, 160, 290] : STOPS[at].x, cy: at === 2 ? [62, 22, 62] : STOPS[at].y }} transition={{ duration: 1.2, ease: "easeInOut" }} />
          {/* Still on its way: a slow ripple, so it does not look stuck. */}
          {at < 2 && <motion.circle cx={STOPS[at].x} cy={STOPS[at].y} className="stroke-clay" strokeWidth="2" animate={{ r: [12, 24], opacity: [0.7, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />}
        </svg>
        <ol aria-hidden className="grid grid-cols-3 text-center text-base leading-tight">
          {labels.map((label, i) => (
            <li key={i} className={i <= at ? "font-semibold" : "text-muted"}>
              {label}
              {i <= at && names[i] && <span className="block font-normal text-clay">{names[i]}</span>}
            </li>
          ))}
        </ol>
      </div>
    </MotionConfig>
  );
}
