/** Compares what was extracted with hand-written labels. */
import type { Item, ItemType, Message } from "./types.js";

export type Label = { types: ItemType[]; done?: boolean; optional?: boolean };
export type Case = [day: number, time: string, sender: string, text: string, label?: Label];

export const toMessages = (cases: Case[]): Message[] =>
  cases.map(([day, time, sender, text], i) => ({ id: `m${i + 1}`, sender, at: `2026-12-${String(day).padStart(2, "0")}T${time}`, text, media: false }));

export function score(cases: Case[], items: Item[]) {
  const found = new Map<string, Item[]>();
  for (const item of items) found.set(item.source.messageId, [...(found.get(item.source.messageId) ?? []), item]);

  const missed: string[] = [];
  const extra: string[] = [];
  const wrongType: string[] = [];
  const wrongStatus: string[] = [];
  let expected = 0;
  let caught = 0;
  let typed = 0;
  let listed = 0;
  let correct = 0;

  cases.forEach(([, , sender, text, label], i) => {
    const got = found.get(`m${i + 1}`) ?? [];
    const line = `${sender}: ${text}`;
    if (label?.optional) return;
    listed += got.length;
    if (!label) {
      if (got.length) extra.push(`${line}  (listed as ${got.map((g) => g.type).join(", ")})`);
      return;
    }
    expected++;
    if (!got.length) return void missed.push(`${line}  (expected ${label.types.join(" or ")})`);
    caught++;
    correct++; // one item per labelled message counts; repeats lower precision
    const match = got.find((g) => label.types.includes(g.type));
    if (match) typed++;
    else wrongType.push(`${line}  (expected ${label.types.join(" or ")}, got ${got[0].type})`);
    const item = match ?? got[0];
    // Only questions and requests are checked for a later reply.
    if (item.type === "question" || item.type === "request") {
      const done = item.status === "done";
      if (done !== !!label.done) wrongStatus.push(`${line}  (${label.done ? "was answered, shown open" : "not answered, shown done"})`);
    }
  });

  return { expected, caught, typed, listed, correct, missed, extra, wrongType, wrongStatus };
}
