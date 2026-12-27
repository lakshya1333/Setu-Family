"use client";
import { ArrowLeft, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthCard, Choice, Field } from "@/components/auth-card";
import { InviteShare } from "@/components/invite-share";
import { Button, ErrorNote } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor, inviteCode, LANGUAGES, RELATIONS, type Session } from "@/lib/session";

type Step = "choose" | "invite" | "you" | "signin" | "share";
type Invite = { code: string; family: string; by: string };
const TITLES: Record<Step, [string, string]> = {
  choose: ["Welcome", "स्वागत है"],
  invite: ["Join your family", "अपने परिवार से जुड़िए"],
  you: ["About you", "अपने बारे में बताइए"],
  signin: ["Your sign-in", "लॉगिन बनाइए"],
  share: ["Invite your family", "घरवालों को बुलाइए"],
};
const choice = "mt-3 flex w-full items-center gap-4 rounded-xl border border-line bg-white p-4 text-left transition-colors hover:border-navy";

/** One path from nothing to being in a family: start one and invite, or arrive through an invite and wait. */
export default function Register() {
  const [step, setStep] = useState<Step>();
  const [invite, setInvite] = useState<Invite>();
  const [typed, setTyped] = useState("");
  const [form, setForm] = useState({ familyName: "", name: "", relation: "", language: "en-IN", login: "", password: "" });
  const [consent, setConsent] = useState(false);
  const [share, setShare] = useState<{ code: string; name: string; home: string }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const go = (to: Step) => { setError(""); setStep(to); };

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }
  const open = (code: string) =>
    run(async () => {
      setInvite({ code, ...(await api<Omit<Invite, "code">>(`/invite/${encodeURIComponent(code)}`)) });
      setStep("you");
    });

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    api<Session>("/session").then((s) => {
      setDemo(s.demo);
      // Already signed in: the invite is used from the family page.
      if (s.signedIn) return window.location.assign(code ? `/family?code=${encodeURIComponent(code)}` : "/family");
      setStep(code ? "invite" : "choose");
      if (code) { setTyped(code); open(code); }
    }).catch(() => setStep("choose"));
  }, []);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { familyName, ...person } = form;
      const session = await api<Session>("/register", "POST", { ...person, consent, ...(invite ? { invite: invite.code } : { familyName }) });
      if (invite) return window.location.assign("/family");
      const family = await api<{ code: string; name: string }>("/family");
      setShare({ ...family, home: homeFor(session) });
      setStep("share");
    });
  };

  if (!step) return <AuthCard title="SetuFamily" hindi="एक पल…"><p role="status" className="mt-4 text-sm text-muted">Loading…</p></AuthCard>;
  const [title, hindi] = TITLES[step];
  const back: Partial<Record<Step, Step>> = { invite: "choose", you: invite ? "invite" : "choose", signin: "you" };

  return (
    <AuthCard title={title} hindi={hindi}>
      {back[step] && <button type="button" onClick={() => { if (back[step] !== "you") setInvite(undefined); go(back[step]!); }} className="mt-3 flex min-h-9 items-center gap-1 text-sm text-muted"><ArrowLeft size={15} />Back</button>}
      {invite && (step === "you" || step === "signin") && <p className="mt-2 rounded-lg bg-amber/35 px-4 py-3 text-sm">{invite.by || "A relative"} invited you to the <b>{invite.family}</b> family.</p>}

      {step === "choose" && (
        <div className="mt-4">
          <button type="button" className={choice} onClick={() => go("you")}>
            <Users className="shrink-0 text-clay" />
            <span><b className="block">Start a new family</b><span className="text-sm text-muted">You are the first one. You invite the others.</span></span>
          </button>
          <button type="button" className={choice} onClick={() => go("invite")}>
            <UserPlus className="shrink-0 text-clay" />
            <span><b className="block">Join my family</b><span className="text-sm text-muted">Someone sent you a link or a code.</span></span>
          </button>
          <Link href="/login" className="mt-5 block text-center text-sm font-medium underline">I already have an account</Link>
          {demo && <a href="/" className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-amber/35 text-sm font-semibold">Try the demo without an account</a>}
        </div>
      )}

      {step === "invite" && (
        <form onSubmit={(e) => { e.preventDefault(); open(inviteCode(typed)); }}>
          <Field label="Invite link or code" required autoFocus autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          {error && <div className="mt-3"><ErrorNote message={error} /></div>}
          <Button type="submit" disabled={busy} className="mt-4 min-h-12 w-full">{busy ? "Checking…" : "Continue"}</Button>
        </form>
      )}

      {step === "you" && (
        <form onSubmit={(e) => { e.preventDefault(); go("signin"); }}>
          {!invite && <Field label="Family name" required maxLength={60} placeholder="Sharma" value={form.familyName} onChange={set("familyName")} />}
          <Field label="Your name" required maxLength={60} autoComplete="name" value={form.name} onChange={set("name")} />
          <fieldset className="mt-4">
            <legend className="text-sm font-medium">In the family I am</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {RELATIONS.map(([value, label]) => (
                <label key={value} className="flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-sm has-checked:border-navy has-checked:bg-navy has-checked:text-ivory has-focus-visible:outline-2">
                  <input type="radio" name="relation" required className="sr-only" value={value} checked={form.relation === value} onChange={() => setForm((f) => ({ ...f, relation: value, language: value === "mum" || value === "dad" || value === "grandparent" ? "hi-IN" : f.language }))} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <Choice label="My language" options={LANGUAGES} value={form.language} onChange={set("language")} />
          <Button type="submit" className="mt-4 min-h-12 w-full">Continue</Button>
        </form>
      )}

      {step === "signin" && (
        <form onSubmit={create}>
          <Field label="Email or mobile number" required autoFocus autoComplete="username" value={form.login} onChange={set("login")} hint="Used only to sign in. No message is sent to it." />
          <Field label="Password" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set("password")} hint="At least 8 characters. Never your bank password or a PIN." />
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 accent-navy" />
            <span>I have read <Link href="/privacy" target="_blank" className="underline">what Setu stores</Link>. What I add is sent to Sarvam to be read, and is visible to my family here.</span>
          </label>
          {error && <div className="mt-3"><ErrorNote message={error} /></div>}
          <Button type="submit" disabled={busy || !consent} className="mt-4 min-h-12 w-full">{busy ? "Creating…" : invite ? "Ask to join" : "Create my family"}</Button>
        </form>
      )}

      {step === "share" && share && (
        <>
          <p className="mt-4 text-[15px]">The {share.name} family is ready. Send this to your relatives, then approve each one when they ask.</p>
          <InviteShare code={share.code} family={share.name} />
          <a href={share.home} className="mt-5 flex min-h-12 items-center justify-center rounded-lg border border-line text-sm font-medium">Continue to SetuFamily</a>
        </>
      )}
    </AuthCard>
  );
}
