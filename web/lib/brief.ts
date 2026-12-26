import type { Item } from "./types";

export type Point = { id: string; itemId?: string; text: string; note: string; due: string | null };
export type Section = { title: string; points: Point[] };

/** The people you might ring: whoever wrote something that is still open. */
export const people = (items: Item[], asked: number) => {
  const names = [...new Set(items.filter((i) => i.status === "open" && !i.mine).map((i) => i.source.sender))];
  // Maa first when she is there; the parent screen's questions have no name of their own.
  names.sort((a, b) => Number(/maa|mom|mummy|amma/i.test(b)) - Number(/maa|mom|mummy|amma/i.test(a)));
  return names.length || !asked ? names : ["Parent"];
};

/** Built only from saved items, so nothing in it is guessed. */
export function brief(items: Item[], person: string, asked: { id: string; question: string }[]): Section[] {
  const open = items.filter((i) => i.status === "open").sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
  const theirs = (i: Item) => !i.mine && i.source.sender === person;
  const point = (i: Item): Point => ({ id: i.id, itemId: i.id, text: i.quote, note: i.summary, due: i.dueDate });
  return [
    { title: `${person} is waiting for an answer`, points: open.filter((i) => theirs(i) && (i.type === "question" || i.type === "request")).map(point) },
    { title: "Asked on the parent screen", points: asked.map((r) => ({ id: r.id, text: r.question, note: "", due: null })) },
    { title: "You promised", points: open.filter((i) => i.mine && i.type === "promise").map(point) },
    { title: `${person} said they would`, points: open.filter((i) => theirs(i) && i.type === "promise").map(point) },
    { title: "Dates to check", points: open.filter((i) => i.type === "date").map(point) },
  ].filter((s) => s.points.length);
}

/** Short enough to listen to on the way, and within what the public demo may speak. */
export const spoken = (person: string, sections: Section[]) =>
  `Before you call ${person}. ${sections.map((s) => `${s.title}: ${s.points.map((p) => p.text).join(". ")}`).join(". ")}`.slice(0, 900);
