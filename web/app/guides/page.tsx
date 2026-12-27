"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, ErrorNote, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { DictateButton, SuggestButton } from "@/components/reply-draft";
import { SAMPLE_GUIDES } from "@/lib/sample-guides";
import { useFamily } from "@/lib/use-family";
import { useSession } from "@/lib/session";
import { useSeen } from "@/lib/use-seen";

const field = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px]";

export default function GuidesPage() {
  const { data, error, load } = useFamily();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [query, setQuery] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [inParentLanguage, setInParentLanguage] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const session = useSession();
  const guest = session?.guest;
  useSeen(data?.requests.filter((r) => r.status === "open" && r.fromId !== session?.user?.id).map((r) => r.id) ?? []);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setFailed("");
    try {
      await work();
      await load();
    } catch (e) {
      setFailed((e as Error).message);
    }
    setBusy(false);
  }

  const open = data?.requests.filter((r) => r.status === "open") ?? [];
  const shown = data?.guides.filter((g) => `${g.title} ${g.body}`.toLowerCase().includes(query.toLowerCase())) ?? [];

  return (
    <>
      <PageTitle title="Family guides">Your parents&apos; assistant answers only from these. Do not put bank passwords, PINs or OTPs here.</PageTitle>
      {(failed || error) && <div className="mb-5"><ErrorNote message={failed || error} onRetry={load} /></div>}

      {open.length > 0 && (
        <section className="mb-10">
          <h2 className="font-serif text-2xl">{open.length === 1 ? "A question for you" : `${open.length} questions for you`}</h2>
          {open.map((r) => (
            <form key={r.id} className="border-b border-line py-4" onSubmit={(e) => { e.preventDefault(); run(() => api(`/requests/${r.id}/answer`, "POST", { answer: replies[r.id], fromEnglish: r.language !== "en-IN" && !inParentLanguage[r.id] })); }}>
              {r.from && <p className="text-sm font-semibold text-clay">{r.from} asked</p>}
              <label htmlFor={r.id} className="block text-lg font-medium">“{r.question}”</label>
              {r.english && <p className="mt-1 text-sm text-muted">In English: {r.english}</p>}
              {r.language !== "en-IN" && (
                <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-navy" checked={!inParentLanguage[r.id]} onChange={(e) => setInParentLanguage({ ...inParentLanguage, [r.id]: !e.target.checked })} />I am writing in English. Translate it for them.</label>
              )}
              <textarea id={r.id} required rows={4} maxLength={3000} placeholder="Write the steps, one per line" value={replies[r.id] ?? ""} onChange={(e) => setReplies({ ...replies, [r.id]: e.target.value })} className={`${field} mt-3`} />
              <div className="mt-2 flex flex-wrap gap-2">
                <DictateButton onText={(text) => setReplies((all) => ({ ...all, [r.id]: [all[r.id], text].filter(Boolean).join(" ") }))} />
                <SuggestButton message={r.question} onText={(text) => setReplies((all) => ({ ...all, [r.id]: text }))} />
              </div>
              <Button type="submit" className="mt-2" disabled={busy}>Send answer and save as guide</Button>
            </form>
          ))}
        </section>
      )}

      {!guest && (
      <form className="space-y-3 rounded-2xl bg-cream p-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api("/guides", "POST", { title, body }); setTitle(""); setBody(""); }); }}>
        <h2 className="font-serif text-2xl">Add a guide</h2>
        <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" placeholder="Title, for example: Starting the washing machine" className={field} />
        <textarea required rows={5} maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Steps" placeholder={"Steps, one per line"} className={field} />
        <DictateButton onText={(text) => setBody((b) => [b, text].filter(Boolean).join("\n"))} />{" "}
        <Button type="submit" disabled={busy}>Save guide</Button>
      </form>
      )}

      <section className="mt-8">
        {!data && !error && <div aria-label="Loading" className="h-24 animate-pulse rounded-xl bg-cream" />}
        {data && !data.guides.length && (
          <div className="border-y border-line py-8">
            <p className="text-muted">No guides yet. Write one above, or start with three examples and correct them for your home.</p>
            <Button variant="secondary" className="mt-4" disabled={busy} onClick={() => run(async () => { for (const g of SAMPLE_GUIDES) await api("/guides", "POST", g); })}>Add example guides</Button>
          </div>
        )}
        {!!data?.guides.length && <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search guides" placeholder="Search guides" className={field} />}
        {shown.map((g) => (
          <details key={g.id} className="border-b border-line py-3">
            <summary className="min-h-8 font-medium">{g.title}</summary>
            <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line text-muted">{g.body}</p>
            {!guest && <Button variant="danger" size="sm" className="mt-2" disabled={busy} onClick={() => run(() => api(`/guides/${g.id}`, "DELETE"))}><Trash2 size={14} />Delete guide</Button>}
          </details>
        ))}
        {!!data?.guides.length && !shown.length && <p className="py-6 text-muted">No guide matches that search.</p>}
      </section>
    </>
  );
}
