"use client";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { onReply } from "@/lib/intro-gate";
import type { Item } from "@/lib/types";
import type { useItems } from "@/lib/use-items";
import { ItemRow } from "./item-row";
import { cn, ErrorNote } from "./ui";

export type View = { id: string; label: string; empty: string; match: (i: Item) => boolean };

export function ItemList({ views, state }: { views: View[]; state: ReturnType<typeof useItems> }) {
  const { items, error, load, patch } = state;
  const [chosen, setChosen] = useState<string | null>(null);
  const [answering, setAnswering] = useState<string | null>(null);

  // Opens the reply box on the oldest waiting question, once the inbox has loaded.
  useEffect(() => {
    const reply = views.find((v) => v.id === "reply");
    if (!items || !reply) return;
    return onReply(() => {
      const first = items.filter(reply.match).sort((a, b) => a.source.at.localeCompare(b.source.at))[0];
      if (!first) return;
      setChosen(reply.id);
      setAnswering(first.id);
    });
  }, [items, views]);

  if (!items) {
    if (error) return <ErrorNote message={error} onRetry={load} />;
    return (
      <div aria-label="Loading" className="space-y-6">
        {[0, 1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-cream" />)}
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="rounded-2xl bg-cream px-6 py-10">
        <p className="font-serif text-2xl">Start with one family chat.</p>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">Export it from WhatsApp and upload the file. You review what Setu finds before anything is saved.</p>
        <Link href="/import" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-navy px-4 text-sm font-medium text-ivory hover:bg-navy/85">Import a chat</Link>
      </div>
    );
  }

  const view = views.find((v) => v.id === chosen) ?? views.find((v) => items.some(v.match)) ?? views[0];
  const shown = items.filter(view.match).sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") || a.source.at.localeCompare(b.source.at));

  return (
    <>
      {error && <div className="mb-4"><ErrorNote message={error} /></div>}
      <div role="group" aria-label="Filter" className="mb-5 flex flex-wrap gap-x-5 gap-y-1">
        {views.map((v) => (
          <button key={v.id} type="button" aria-pressed={v === view} onClick={() => setChosen(v.id)} className={cn("min-h-10 border-b-2 text-sm transition-colors", v === view ? "border-clay font-semibold" : "border-transparent text-muted hover:text-navy")}>
            {v.label} <span className="tabular-nums text-muted">{items.filter(v.match).length}</span>
          </button>
        ))}
      </div>
      {shown.length ? (
        <ul key={view.id}><AnimatePresence initial={false}>{shown.map((i) => <ItemRow key={i.id} item={i} onPatch={patch} answering={i.id === answering} />)}</AnimatePresence></ul>
      ) : (
        <p className="border-y border-line py-10 text-muted">{view.empty}</p>
      )}
    </>
  );
}
