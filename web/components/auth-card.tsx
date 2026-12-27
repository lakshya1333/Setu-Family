"use client";
import Link from "next/link";
import { Mark } from "./shell";

export function AuthCard({ title, hindi, children }: { title: string; hindi: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-navy px-5 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-ivory p-7">
        <Mark className="w-12 text-clay" />
        <h1 className="mt-3 font-serif text-4xl">{title}</h1>
        <p lang="hi" className="mt-1 text-muted">{hindi}</p>
        {children}
        <Link href="/privacy" className="mt-5 block text-center text-[13px] text-muted underline">What Setu stores and who can see it</Link>
      </div>
    </main>
  );
}

const box = "mt-1.5 min-h-12 w-full rounded-lg border border-line bg-white px-3 text-base";

export function Field({ label, hint, ...props }: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="mt-4 block text-sm font-medium">
      {label}
      <input className={box} {...props} />
      {hint && <span className="mt-1 block text-[13px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Choice({ label, options, ...props }: { label: string; options: [string, string][] } & React.ComponentProps<"select">) {
  return (
    <label className="mt-4 block text-sm font-medium">
      {label}
      <select className={box} {...props}>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  );
}
