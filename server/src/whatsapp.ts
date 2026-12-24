import type { Message } from "./types.js";

// Android: 24/12/26, 10:15 pm - Maa: text      iOS: [24/12/26, 10:15:32 PM] Maa: text
const LINE = /^\[?(\d{1,2})[\/.](\d{1,2})[\/.](\d{2}|\d{4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*([ap]\.?\s?m\.?)?\]?\s*(?:-\s)?(.*)$/i;
const MEDIA = /^<?(media omitted|.*(image|video|audio|sticker|gif|document) omitted|.*\(file attached\)|<attached: .*>)>?$/i;

export type Parsed = { messages: Message[]; participants: string[]; dateOrder: "DMY" | "MDY"; ambiguousDates: boolean };

export function parseChat(raw: string): Parsed {
  const lines = raw.replace(/[\u200e\u200f\ufeff\u202a-\u202e]/g, "").replace(/[\u202f\u00a0]/g, " ").split(/\r?\n/);

  let dayFirst = false;
  let monthFirst = false;
  for (const line of lines) {
    const m = LINE.exec(line);
    if (!m) continue;
    if (+m[1] > 12) dayFirst = true;
    if (+m[2] > 12) monthFirst = true;
  }
  const dateOrder = monthFirst && !dayFirst ? "MDY" : "DMY";

  const messages: Message[] = [];
  let current: Message | null = null;
  for (const line of lines) {
    const m = LINE.exec(line);
    if (!m) {
      if (current && line.trim()) current.text += "\n" + line;
      continue;
    }
    const [, a, b, y, h, min, meridiem, rest] = m;
    const colon = rest.indexOf(": ");
    if (colon < 1) {
      current = null; // system notice such as "Messages are end-to-end encrypted"
      continue;
    }
    let hour = +h;
    if (meridiem) hour = (hour % 12) + (meridiem.toLowerCase().startsWith("p") ? 12 : 0);
    const day = dateOrder === "DMY" ? +a : +b;
    const month = dateOrder === "DMY" ? +b : +a;
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) continue;
    const year = y.length === 2 ? 2000 + +y : +y;
    const pad = (n: number) => String(n).padStart(2, "0");
    const text = rest.slice(colon + 2);
    current = {
      id: `m${messages.length + 1}`,
      sender: rest.slice(0, colon).trim(),
      at: `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${min}`,
      text,
      media: MEDIA.test(text.trim()),
    };
    messages.push(current);
  }
  return {
    messages,
    participants: [...new Set(messages.map((m) => m.sender))],
    dateOrder,
    ambiguousDates: !dayFirst && !monthFirst && messages.length > 0,
  };
}
