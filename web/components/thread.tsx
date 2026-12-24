import { stamp } from "@/lib/format";
import type { Source } from "@/lib/types";
import { cn } from "./ui";

/** The original conversation, with the message an item came from picked out. */
export function Thread({ messages, highlight }: { messages: Source[]; highlight: string }) {
  return (
    <ol className="space-y-1.5 rounded-xl bg-cream p-3">
      {messages.map((m) => (
        <li key={m.messageId} className={cn("max-w-[92%] rounded-lg px-3 py-2 text-sm", m.messageId === highlight ? "bg-amber/45 ring-1 ring-amber" : "bg-ivory")}>
          <span className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted"><b className="font-semibold text-navy">{m.sender}</b>{stamp(m.at)}</span>
          <span className="whitespace-pre-wrap break-words">{m.text}</span>
        </li>
      ))}
    </ol>
  );
}
