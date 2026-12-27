"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthCard, Field } from "@/components/auth-card";
import { Button, ErrorNote } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor, useSession, type Session } from "@/lib/session";

/** Only paths on this site: "//elsewhere.com" is another site. */
const goTo = (session: Session) => {
  const next = new URLSearchParams(window.location.search).get("next");
  window.location.assign(next && next !== "/" && /^\/(?![/\\])/.test(next) ? next : homeFor(session));
};

export default function Login() {
  const [forgot, setForgot] = useState(false);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const demo = useSession()?.demo;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      goTo(await api<Session>(forgot ? "/recover" : "/session", "POST", forgot ? { login, recoveryCode, password } : { login, password }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthCard title={forgot ? "New password" : "SetuFamily"} hindi={forgot ? "रिकवरी कोड डालिए" : "अपने परिवार में आइए"}>
      <form onSubmit={submit}>
        <Field label="Email or mobile number" required autoFocus autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} />
        {forgot && <Field label="Recovery code" required autoComplete="off" value={recoveryCode} onChange={(e) => setRecoveryCode(e.target.value)} hint="The code you made under Family and account. Without one, a password cannot be reset yet." />}
        <Field label={forgot ? "New password" : "Password"} type="password" required minLength={forgot ? 8 : undefined} autoComplete={forgot ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <div className="mt-3"><ErrorNote message={error} /></div>}
        <Button type="submit" disabled={busy} className="mt-4 min-h-12 w-full">{busy ? "Checking…" : forgot ? "Set new password" : "Sign in"}</Button>
      </form>
      <button type="button" className="mt-3 block w-full text-center text-sm underline" onClick={() => { setForgot(!forgot); setError(""); setPassword(""); }}>{forgot ? "Back to sign in" : "Forgot your password?"}</button>
      <Link href="/register" className="mt-5 flex min-h-12 items-center justify-center rounded-lg border border-line text-sm font-medium">New here? Create your account</Link>
      {demo && <a href="/" className="mt-3 block text-center text-sm font-medium underline">Try the demo without an account</a>}
    </AuthCard>
  );
}
