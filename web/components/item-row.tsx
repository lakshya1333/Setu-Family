"use client";
import { CalendarDays, Check, ChevronDown, RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { day, stamp, today, trust } from "@/lib/format";
import type { Item } from "@/lib/types";
import { ReplyDraft } from "./reply-draft";
import { Thread } from "./thread";
import { Button, cn } from "./ui";

export const KIND: Record<Item["type"], string> = { question: "Question", request: "Request", promise: "Promise", date: "Date", info: "Update" };

export function ItemRow({ item, onPatch, answering }: { item: Item; answering?: boolean; onPatch: (id: string, patch: Partial<Pick<Item, "status" | "dueDate">>) => void }) {
  const [open, setOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const active = item.status === "open";
  const who = item.type === "promise" ? (item.mine ? "You promised" : `${item.person} promised`) : item.mine ? "You said" : `${item.source.sender} said`;
  const passed = active && item.dueDate && item.dueDate < today();
  const context = item.answer && !item.context.some((m) => m.messageId === item.answer!.messageId) ? [...item.context, item.answer] : item.context;

  return (
    <motion.li layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 24 }} className="border-b border-line py-6 first:border-t">
      <p className="flex flex-wrap items-baseline gap-x-3 text-[13px] text-muted">
        <span className="font-semibold text-clay">{who}</span>
        <span>{stamp(item.source.at)}</span>
        {item.demo && <span className="rounded bg-amber/35 px-1.5 text-navy">Sample</span>}
      </p>
      <blockquote className={cn("mt-1.5 text-xl leading-snug font-medium break-words", !active && "text-muted")}>“{item.quote}”</blockquote>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{item.summary}</p>
      {active && item.suggestedAction && <p className="mt-1 text-[15px]">Next: {item.suggestedAction}</p>}
      {item.answer && <p className="mt-2 text-sm">Answered later by {item.answer.sender}: “{item.answer.text}”</p>}
      {!active && !item.answer && <p className="mt-2 text-sm">{item.status === "done" ? "Marked done" : item.status === "cancelled" ? "Cancelled" : "Dismissed"}</p>}

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
        <span>{KIND[item.type]}</span>
        <span title="How sure the reading is. Check the original message.">{trust(item.confidence)}, {Math.round(item.confidence * 100)}%</span>
        {item.dueDate && <span className="flex items-center gap-1.5"><CalendarDays size={14} />{day(item.dueDate)}</span>}
        {passed && <span className="text-clay">Date has passed. Did this happen?</span>}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {active ? (
          <>
            <Button size="sm" onClick={() => onPatch(item.id, { status: "done" })}><Check size={15} />{item.type === "question" ? "Replied" : "Done"}</Button>
            {(item.type === "promise" || item.type === "date" || item.type === "request") && <Button size="sm" variant="secondary" aria-expanded={moving} onClick={() => setMoving(!moving)}>Reschedule</Button>}
            <Button size="sm" variant="ghost" onClick={() => onPatch(item.id, { status: item.type === "promise" ? "cancelled" : "dismissed" })}><X size={15} />{item.type === "promise" ? "Cancel promise" : "Dismiss"}</Button>
          </>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => onPatch(item.id, { status: "open" })}><RotateCcw size={14} />Reopen</Button>
        )}
        <Button size="sm" variant="ghost" className="sm:ml-auto" aria-expanded={open} onClick={() => setOpen(!open)}>
          Show in chat<ChevronDown size={15} className={cn("transition-transform", open && "rotate-180")} />
        </Button>
      </div>

      {active && !item.mine && (item.type === "question" || item.type === "request") && <ReplyDraft message={item.quote} open={answering} />}

      {moving && active && (
        <label className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          New date
          <input type="date" min={today()} defaultValue={item.dueDate ?? ""} className="min-h-10 rounded-lg border border-line bg-white px-3" onChange={(e) => { if (e.target.value >= today()) { onPatch(item.id, { dueDate: e.target.value }); setMoving(false); } }} />
        </label>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="pt-3"><Thread messages={context} highlight={item.source.messageId} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
