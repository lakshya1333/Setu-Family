"use client";
import { Check, Loader2, Phone, Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { SendVideo } from "@/components/video-messages";
import { useSession } from "@/lib/session";
import { Button, cn, ErrorNote, PageTitle } from "@/components/ui";
import { brief, people, spoken } from "@/lib/brief";
import { day } from "@/lib/format";
import { useFamily } from "@/lib/use-family";
import { useItems } from "@/lib/use-items";
import { useSpeaker } from "@/lib/voice";

export default function CallPage() {
  const { items, error, load, patch } = useItems();
  const family = useFamily();
  const speaker = useSpeaker();
  const guest = useSession()?.guest;
  const [chosen, setChosen] = useState("");
  const [number, setNumber] = useState("");
  const [failed, setFailed] = useState("");

  const asked = family.data?.requests.filter((r) => r.status === "open") ?? [];
  const names = people(items ?? [], asked.length);
  const person = names.includes(chosen) ? chosen : (names[0] ?? "");
  const sections = person ? brief(items ?? [], person, asked) : [];
  const digits = number.replace(/[^\d+]/g, "");

  // The number stays in this browser. It is never sent to the server or to Sarvam.
  useEffect(() => {
    try {
      setNumber(localStorage.getItem(`setu-phone-${person}`) ?? "");
    } catch {}
  }, [person]);
  const save = (value: string) => {
    setNumber(value);
    try {
      localStorage.setItem(`setu-phone-${person}`, value);
    } catch {}
  };

  const listen = () => {
    if (speaker.state === "playing") return speaker.stop();
    setFailed("");
    speaker.play(spoken(person, sections), "en-IN").catch((e) => setFailed(e.message));
  };

  return (
    <>
      <PageTitle title="Before you call">What is still open, taken from your saved messages, so nothing gets forgotten on the phone.</PageTitle>
      {(error || failed) && <div className="mb-5"><ErrorNote message={error || failed} onRetry={error ? load : undefined} /></div>}
      {!items && !error && <div aria-label="Loading" className="h-32 animate-pulse rounded-xl bg-cream" />}
      {items && !person && <p className="rounded-2xl bg-cream px-6 py-10">Nothing is waiting to be talked about. Import a chat to fill this in.</p>}

      {guest === false && <SendVideo />}

      {person && (
        <>
          {names.length > 1 && (
            <div role="group" aria-label="Who are you calling?" className="mb-5 flex flex-wrap gap-2">
              {names.map((n) => (
                <Button key={n} size="sm" variant={n === person ? "primary" : "secondary"} aria-pressed={n === person} onClick={() => { speaker.stop(); setChosen(n); }}>{n}</Button>
              ))}
            </div>
          )}

          <div className="rounded-2xl bg-cream p-5">
            <label className="block text-sm font-medium" htmlFor="number">{person}&apos;s phone number</label>
            <p className="text-[13px] text-muted">Kept in this browser only.</p>
            <input id="number" type="tel" inputMode="tel" maxLength={20} value={number} onChange={(e) => save(e.target.value)} placeholder="+91 …" className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px]" />
            <div className="mt-3 flex flex-wrap gap-2">
              {digits.length >= 8 ? (
                <a href={`tel:${digits}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-navy px-5 text-sm font-medium text-ivory hover:bg-navy/85"><Phone size={16} />Call {person}</a>
              ) : (
                <Button disabled><Phone size={16} />Add a number to call</Button>
              )}
              {!!sections.length && (
                <Button variant="secondary" disabled={speaker.state === "loading"} onClick={listen}>
                  {speaker.state === "loading" ? <Loader2 size={16} className="animate-spin" /> : speaker.state === "playing" ? <Square size={13} fill="currentColor" /> : <Volume2 size={16} />}
                  {speaker.state === "playing" ? "Stop" : "Listen to this list"}
                </Button>
              )}
            </div>
          </div>

          {sections.map((s) => (
            <section key={s.title} className="mt-8">
              <h2 className="font-serif text-2xl">{s.title}</h2>
              <ul className="mt-2">
                {s.points.map((p) => (
                  <li key={p.id} className="flex items-start gap-4 border-b border-line py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-lg leading-snug font-medium break-words">“{p.text}”</p>
                      {p.note && <p className="mt-1 text-[15px] text-muted">{p.note}</p>}
                      {p.due && <p className={cn("mt-1 text-[13px] text-clay")}>{day(p.due)}</p>}
                    </div>
                    {p.itemId && <Button size="sm" variant="secondary" aria-label={`Mark done: ${p.text}`} onClick={() => patch(p.itemId!, { status: "done" })}><Check size={15} />Done</Button>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!sections.length && <p className="mt-8 border-y border-line py-10 text-muted">Nothing open for {person}. Just call and say hello.</p>}
          <p className="mt-6 text-[13px] text-muted">Setu cannot tell whether a call happened. Mark each point done yourself.</p>
        </>
      )}
    </>
  );
}
