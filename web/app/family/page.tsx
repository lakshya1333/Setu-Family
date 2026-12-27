"use client";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Choice, Field } from "@/components/auth-card";
import { InviteShare } from "@/components/invite-share";
import { RecoveryCode } from "@/components/recovery";
import { Button, ErrorNote, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor, inviteCode, LANGUAGES, RELATIONS, useSession, type Relation, type Role, type Session } from "@/lib/session";

type Person = { id: string; name: string; relation: Relation; role: Role; login?: string };
type Family = { name: string; role: Role; by?: string; members?: Person[]; pending?: Person[]; code?: string; codeExpires?: string } | null;
const relationName = (r: Relation) => RELATIONS.find(([key]) => key === r)?.[1] ?? r;

export default function FamilyPage() {
  const session = useSession();
  const [family, setFamily] = useState<Family>();
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState("");
  const [sure, setSure] = useState("");

  const load = useCallback(() => api<Family>("/family").then(setFamily).catch((e) => setError(e.message)), []);
  const signedOut = session && !session.signedIn;
  useEffect(() => {
    if (signedOut) return window.location.assign("/login?next=/family");
    if (session) load();
    setCode(new URLSearchParams(window.location.search).get("code") ?? "");
  }, [session, signedOut, load]);
  // A waiting person, or an owner with the page open, sees changes without reloading.
  useEffect(() => {
    if (!family || (family.role !== "pending" && family.role !== "owner")) return;
    const waiting = family.role === "pending";
    const timer = setInterval(async () => {
      if (!waiting) return load();
      // Approved: go straight in.
      const s = await api<Session>("/session").catch(() => null);
      if (s?.user && s.user.role !== "pending") window.location.assign(homeFor(s));
    }, waiting ? 5_000 : 15_000);
    return () => clearInterval(timer);
  }, [family, load]);

  /** Runs one change, then reloads the page so every screen sees the new role. */
  const act = (path: string, method: string, body?: unknown, reload = false) => {
    setError("");
    setSure("");
    return api<Session>(path, method, body)
      .then((s) => (reload ? window.location.assign(path === "/session" || (path === "/account" && method === "DELETE") ? "/login" : s?.user ? homeFor(s) : "/family") : load()))
      .catch((e) => setError(e.message));
  };
  /** A second click confirms anything that cannot be undone. */
  const Confirm = ({ id, label, question, run }: { id: string; label: string; question: string; run: () => void }) =>
    sure === id ? (
      <span className="flex flex-wrap items-center gap-2 text-sm">{question}<Button size="sm" onClick={run}>{label}</Button><Button size="sm" variant="ghost" onClick={() => setSure("")}>Keep</Button></span>
    ) : (
      <Button size="sm" variant="danger" onClick={() => setSure(id)}>{label}</Button>
    );

  if (!session?.user || family === undefined) return error ? <ErrorNote message={error} onRetry={load} /> : <p role="status" className="text-muted">Loading…</p>;
  const me = session.user;

  return (
    <>
      <PageTitle title={family ? `${family.name} family` : "Your family"}>
        {!family ? "Start a family, or join one with the link a relative sent you." : family.role === "pending" ? "Your request is waiting." : "Only the people listed here can see what this family saves."}
      </PageTitle>
      {error && <div className="mb-4"><ErrorNote message={error} /></div>}

      {!family && (
        <div className="grid gap-4 sm:grid-cols-2">
          <form className="rounded-2xl border border-line p-5" onSubmit={(e) => { e.preventDefault(); act("/family/join", "POST", { code: inviteCode(code) }, true); }}>
            <h2 className="font-serif text-2xl">Join a family</h2>
            <Field label="Invite link or code" required autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
            <Button type="submit" className="mt-3 w-full">Ask to join</Button>
          </form>
          <form className="rounded-2xl border border-line p-5" onSubmit={(e) => { e.preventDefault(); act("/family", "POST", { name }, true); }}>
            <h2 className="font-serif text-2xl">Start a family</h2>
            <Field label="Family name" required maxLength={60} placeholder="Sharma" value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" variant="secondary" className="mt-3 w-full">Create family</Button>
          </form>
        </div>
      )}

      {family?.role === "pending" && (
        <div className="rounded-2xl bg-cream p-5">
          <h2 className="font-serif text-2xl">Waiting for {family.by || "the owner"} to say yes</h2>
          <p className="mt-2">Ask them to open SetuFamily. This page takes you in as soon as they approve.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => act("/session", "DELETE", undefined, true)}>Sign out</Button>
            <Button variant="ghost" onClick={() => act(`/family/members/${me.id}`, "DELETE", undefined, true)}>Cancel my request</Button>
          </div>
        </div>
      )}

      {family?.members && (
        <>
          <Link href={homeFor(session)} className="inline-flex min-h-11 items-center rounded-lg bg-navy px-5 text-sm font-medium text-ivory">Open Setu</Link>

          {!!family.pending?.length && (
            <section className="mt-6 rounded-2xl border-2 border-amber p-5">
              <h2 className="font-serif text-2xl">Waiting to join</h2>
              <p className="text-sm text-muted">Approve only people you know. They will see everything the family has saved.</p>
              {family.pending.map((p) => (
                <div key={p.id} className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <p className="flex-1 basis-48"><b>{p.name}</b>, {relationName(p.relation)}<span className="block text-sm text-muted">{p.login}</span></p>
                  <Button size="sm" onClick={() => act(`/family/requests/${p.id}`, "POST", { approve: true })}>Approve</Button>
                  <Button size="sm" variant="ghost" onClick={() => act(`/family/requests/${p.id}`, "POST", { approve: false })}>Decline</Button>
                </div>
              ))}
            </section>
          )}

          {family.code && (
            <section className="mt-6 rounded-2xl bg-cream p-5">
              <h2 className="font-serif text-2xl">Invite your family</h2>
              <InviteShare code={family.code} family={family.name} />
              <p className="mt-3 text-sm text-muted">The link works until {new Date(family.codeExpires!).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}. You approve each person before they see anything.</p>
              <Button variant="ghost" size="sm" className="mt-1 -ml-3" onClick={() => act("/family/code", "POST")}><RefreshCw size={15} />Stop this link and make a new one</Button>
            </section>
          )}

          <section className="mt-6">
            <h2 className="font-serif text-2xl">Members</h2>
            {family.members.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-2 border-b border-line py-3">
                <p className="flex-1 basis-48"><b>{p.name}</b>{p.id === me.id && " (you)"}<span className="block text-sm text-muted">{relationName(p.relation)}{p.role === "owner" && ", owner"}</span></p>
                {me.role === "owner" && p.id !== me.id && (
                  <>
                    <Confirm id={`own${p.id}`} label="Make owner" question={`Hand the family to ${p.name}?`} run={() => act(`/family/owner/${p.id}`, "POST", undefined, true)} />
                    <Confirm id={`rm${p.id}`} label="Remove" question={`Remove ${p.name}?`} run={() => act(`/family/members/${p.id}`, "DELETE")} />
                  </>
                )}
              </div>
            ))}
            <div className="mt-3"><Confirm id="leave" label="Leave family" question={family.members.length === 1 ? "You are the only member, so everything saved will be deleted." : "Leave this family?"} run={() => act(`/family/members/${me.id}`, "DELETE", undefined, true)} /></div>
          </section>
        </>
      )}

      {/* While waiting, the page has one job. */}
      {family?.role !== "pending" && (
      <section className="mt-10 border-t border-line pt-6">
        <h2 className="font-serif text-2xl">Your account</h2>
        <p className="text-sm text-muted">Signed in as {me.login}</p>
        <form className="grid gap-x-4 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); act("/account", "PATCH", f, true); }}>
          <Field label="Name" name="name" required defaultValue={me.name} />
          <Choice label="I am" name="relation" options={RELATIONS} defaultValue={me.relation} />
          <Choice label="Language" name="language" options={LANGUAGES} defaultValue={me.language} />
          <Button type="submit" variant="secondary" className="mt-3 justify-self-start">Save details</Button>
        </form>

        <details className="mt-5">
          <summary className="cursor-pointer text-sm font-medium">Change password</summary>
          <form className="max-w-sm" onSubmit={(e) => { e.preventDefault(); act("/account", "PATCH", Object.fromEntries(new FormData(e.currentTarget)), true); }}>
            <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
            <Field label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" />
            <Button type="submit" variant="secondary" className="mt-3">Change password</Button>
          </form>
        </details>

        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-medium">{me.hasRecovery ? "Make a new recovery code" : "Set up a recovery code"}</summary>
          <div className="max-w-sm">
            {recovery ? (
              <RecoveryCode code={recovery} onDone={() => window.location.reload()} />
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); setError(""); api<{ recoveryCode: string }>("/account/recovery", "POST", Object.fromEntries(new FormData(e.currentTarget))).then((r) => setRecovery(r.recoveryCode)).catch((err) => setError(err.message)); }}>
                <p className="mt-2 text-sm">It lets you set a new password if you forget this one.</p>
                <Field label="Your password" name="password" type="password" required autoComplete="current-password" />
                <Button type="submit" variant="secondary" className="mt-3">Show my code</Button>
              </form>
            )}
          </div>
        </details>

        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-medium">Delete my account</summary>
          <form className="max-w-sm" onSubmit={(e) => { e.preventDefault(); act("/account", "DELETE", Object.fromEntries(new FormData(e.currentTarget)), true); }}>
            <p className="mt-2 text-sm">This cannot be undone. If you are the only member, the family&apos;s saved data is deleted too.</p>
            <Field label="Your password" name="password" type="password" required autoComplete="current-password" />
            <Button type="submit" className="mt-3">Delete account for good</Button>
          </form>
        </details>

        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
          <Button variant="secondary" onClick={() => act("/session", "DELETE", undefined, true)}>Sign out</Button>
          {family?.members && <a href="/api/export" className="underline">Download family data</a>}
          <Link href="/privacy" className="underline">Privacy</Link>
        </div>
      </section>
      )}
    </>
  );
}
