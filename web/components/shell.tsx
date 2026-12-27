"use client";
import { BookOpen, Handshake, Inbox, Mic, Phone, Upload, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/session";
import { DemoNote } from "./demo-note";
import { JoinRequests } from "./join-requests";
import { Intro } from "./intro";
import { cn } from "./ui";

const links = [
  { href: "/", label: "Inbox", icon: Inbox },
  { href: "/call", label: "Call", icon: Phone },
  { href: "/promises", label: "Promises", icon: Handshake },
  { href: "/guides", label: "Guides", icon: BookOpen },
  { href: "/import", label: "Import", icon: Upload },
];

/** Two banks joined by an arc: the bridge in the name. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className={className} aria-hidden>
      <path d="M2 17C8 1 24 1 30 17" />
      <path d="M2 17h28M10 8v9M16 5v12M22 8v9" strokeWidth="1.5" />
    </svg>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const session = useSession();
  const guest = session?.guest;
  // Someone still waiting for approval, or between families, has nothing to navigate to yet.
  const outside = session?.user && session.user.role !== "owner" && session.user.role !== "member";
  const shown = outside ? [] : links;
  if (["/parent", "/login", "/register", "/privacy"].includes(path)) return <>{children}</>; // no menu: parents get their own simpler screen
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      {path === "/" && <Intro />}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy p-5 text-ivory md:flex">
        <Link href="/" className="flex items-center gap-2.5 font-serif text-2xl"><Mark className="w-8 text-amber" />SetuFamily</Link>
        <nav className="mt-10 space-y-1">
          {shown.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors", path === href ? "bg-ivory/12" : "text-ivory/70 hover:bg-ivory/7 hover:text-ivory")}>
              <Icon size={17} />{label}
            </Link>
          ))}
        </nav>
        <Link href="/parent" className="mt-8 flex items-center gap-3 rounded-lg border border-ivory/20 px-3 py-2.5 text-sm hover:bg-ivory/7"><Mic size={17} className="text-amber" />Parent screen</Link>
        {session && <Link href={session.signedIn ? "/family" : "/register"} aria-current={path === "/family" ? "page" : undefined} className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ivory/80 hover:bg-ivory/7"><Users size={17} />{session.signedIn ? "Family and account" : "Create your family"}</Link>}
        <p className="mt-auto text-[13px] leading-relaxed text-ivory/70"><span lang="hi" className="block text-amber">माँ की बात, चैट में खोए नहीं</span>No parent&apos;s message gets buried.</p>
      </aside>
      <div>
        <div className="flex items-center gap-2 bg-navy px-5 py-3.5 font-serif text-xl text-ivory md:hidden"><Mark className="w-7 text-amber" />SetuFamily<span className="ml-auto" />{session && <Link href={session.signedIn ? "/family" : "/register"} aria-label={session.signedIn ? "Family and account" : "Create your family"} className="grid min-h-9 min-w-9 place-items-center rounded-lg border border-ivory/25"><Users size={16} /></Link>}<Link href="/parent" className="flex min-h-9 items-center gap-2 rounded-lg border border-ivory/25 px-3 font-sans text-sm"><Mic size={15} className="text-amber" />Parent</Link></div>
        <main className="mx-auto max-w-3xl px-4 pt-7 pb-28 sm:px-8 md:pt-12 md:pb-16">{guest && <DemoNote />}{session?.user?.role === "owner" && path !== "/family" && <JoinRequests />}{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-ivory pb-[env(safe-area-inset-bottom)] md:hidden">
        {shown.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-xs", path === href ? "font-semibold text-clay" : "text-muted")}>
            <Icon size={20} />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
