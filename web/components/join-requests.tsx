"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

/** Tells the owner that someone is waiting, on whichever screen they are. */
export function JoinRequests() {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    const load = () => api<{ pending?: { name: string }[] } | null>("/family").then((f) => setNames(f?.pending?.map((p) => p.name) ?? [])).catch(() => {});
    load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, []);
  if (!names.length) return null;
  return (
    <Link href="/family" className="mb-5 flex items-center justify-between gap-3 rounded-lg border-2 border-amber bg-amber/20 px-4 py-3 text-sm">
      <span><b>{names[0]}</b>{names.length > 1 ? ` and ${names.length - 1} more want` : " wants"} to join your family.</span>
      <span className="font-semibold underline">Review</span>
    </Link>
  );
}
