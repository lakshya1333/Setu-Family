"use client";
import { useState } from "react";
import { Mark } from "@/components/shell";
import { Button, ErrorNote } from "@/components/ui";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";

export default function Login() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const demo = useSession()?.demo;

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/session", "POST", { passcode });
      const next = new URLSearchParams(window.location.search).get("next") ?? "/";
      // Only paths on this site: "//elsewhere.com" is another site.
      window.location.assign(/^\/(?![/\\])/.test(next) ? next : "/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-navy px-5 py-10">
      <form onSubmit={signIn} className="w-full max-w-sm rounded-2xl bg-ivory p-7">
        <Mark className="w-12 text-clay" />
        <h1 className="mt-3 font-serif text-4xl">SetuFamily</h1>
        <p lang="hi" className="mt-1 text-muted">परिवार का पासकोड डालिए</p>
        <label htmlFor="passcode" className="mt-6 block text-sm font-medium">Family passcode</label>
        <input id="passcode" type="password" required autoFocus autoComplete="current-password" value={passcode} onChange={(e) => setPasscode(e.target.value)} className="mt-1.5 min-h-12 w-full rounded-lg border border-line bg-white px-3 text-lg" />
        {error && <div className="mt-3"><ErrorNote message={error} /></div>}
        <Button type="submit" disabled={busy || !passcode} className="mt-4 min-h-12 w-full">{busy ? "Checking…" : "Sign in"}</Button>
        {demo && <a href="/" className="mt-4 block text-center text-sm font-medium underline">Try the demo without a passcode</a>}
      </form>
    </main>
  );
}
