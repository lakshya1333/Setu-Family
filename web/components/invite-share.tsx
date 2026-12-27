"use client";
import { Copy, Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui";

/** Sends the invite link. WhatsApp opens with the message written; the person picks who gets it and presses send. */
export function InviteShare({ code, family }: { code: string; family: string }) {
  const [copied, setCopied] = useState("");
  const link = () => `${window.location.origin}/register?code=${code}`;
  const message = () => `Join the ${family} family on SetuFamily: ${link()}`;
  return (
    <div className="mt-3">
      <Button className="min-h-12 w-full" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(message())}`, "_blank", "noopener")}><Share2 size={16} />Share on WhatsApp</Button>
      <Button variant="secondary" className="mt-2 w-full" onClick={() => navigator.clipboard.writeText(link()).then(() => setCopied(code)).catch(() => setCopied("failed"))}><Copy size={15} />{copied === code ? "Link copied" : "Copy invite link"}</Button>
      {copied === "failed" && <p role="alert" className="mt-2 text-sm">Copying did not work. Use the code below.</p>}
      <p className="mt-2 text-center text-sm text-muted">or tell them the code <b className="font-mono tracking-wider text-navy select-all">{code}</b></p>
    </div>
  );
}
