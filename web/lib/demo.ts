import type { Item, ItemType, Source } from "./types";

// Hand-written examples so the screens can be explored without an API key. Not Sarvam output.
const s = (messageId: string, sender: string, at: string, text: string): Source => ({ messageId, sender, at, text });
const make = (type: ItemType, source: Source, summary: string, suggestedAction: string, dueDate: string | null = null): Item => ({
  id: crypto.randomUUID(), type, source, summary, suggestedAction, dueDate,
  person: source.sender, confidence: 0.9, status: "open", quote: source.text, context: [source], answer: null, demo: true,
});

export const demoItems = (): Item[] => [
  make("question", s("d1", "Maa", "2026-12-21T10:05", "Beta, dawai khatam ho gayi. Kab mangwaoge?"), "Maa's medicine has run out and she is asking when you will order it.", "Reply to Maa and order the medicine."),
  make("question", s("d2", "Maa", "2026-12-22T18:45", "TV mein WiFi kaise lagate hain? Netflix nahi chal raha"), "Maa needs help connecting the TV to WiFi.", "Send Maa the steps or call her."),
  { ...make("promise", s("d3", "Rohan", "2026-12-20T20:52", "Pakka maa, Sunday ko call karunga"), "You promised to call Maa on Sunday.", "Call Maa.", "2026-12-27"), mine: true },
  make("date", s("d4", "Papa", "2026-12-19T09:15", "Bijli ka bill 28 tareekh tak bharna hai"), "The electricity bill is due on 28 December.", "Check that the bill is paid.", "2026-12-28"),
];
export const DEMO_ME = "Rohan";
