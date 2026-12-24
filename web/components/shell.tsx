"use client";
import { Handshake, Inbox, Upload } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "./ui";

const links = [
  { href: "/", label: "Inbox", icon: Inbox },
  { href: "/promises", label: "Promises", icon: Handshake },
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
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy p-5 text-ivory md:flex">
        <Link href="/" className="flex items-center gap-2.5 font-serif text-2xl"><Mark className="w-8 text-amber" />SetuFamily</Link>
        <nav className="mt-10 space-y-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors", path === href ? "bg-ivory/12" : "text-ivory/70 hover:bg-ivory/7 hover:text-ivory")}>
              <Icon size={17} />{label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-[13px] leading-relaxed text-ivory/70"><span lang="hi" className="block text-amber">माँ की बात, चैट में खोए नहीं</span>No parent&apos;s message gets buried.</p>
      </aside>
      <div>
        <div className="flex items-center gap-2 bg-navy px-5 py-3.5 font-serif text-xl text-ivory md:hidden"><Mark className="w-7 text-amber" />SetuFamily</div>
        <main className="mx-auto max-w-3xl px-4 pt-7 pb-28 sm:px-8 md:pt-12 md:pb-16">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-ivory pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-xs", path === href ? "font-semibold text-clay" : "text-muted")}>
            <Icon size={20} />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
