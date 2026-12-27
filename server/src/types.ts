export type Message = {
  id: string;
  sender: string;
  /** Local time exactly as the export recorded it: YYYY-MM-DDTHH:mm */
  at: string;
  text: string;
  media: boolean;
};

export type ItemType = "question" | "request" | "promise" | "date" | "info";
export type ItemStatus = "open" | "done" | "cancelled" | "dismissed";

export type Source = { messageId: string; sender: string; at: string; text: string };

export type Item = {
  id: string;
  type: ItemType;
  summary: string;
  suggestedAction: string;
  person: string;
  dueDate: string | null;
  confidence: number;
  status: ItemStatus;
  quote: string;
  source: Source;
  context: Source[];
  answer: Source | null;
  /** Set on the screen when saved: did the person importing send or promise this? */
  mine?: boolean;
  /** Hand-written sample result, not produced by Sarvam. */
  demo?: boolean;
  /** Who saved it, so "mine" is true only for that person. */
  savedBy?: string;
};

export type Guide = { id: string; title: string; body: string; updatedAt: string };

/** A dubbed video message from the child. Sarvam keeps the video; Setu keeps only the job number. */
export type VideoMessage = { id: string; jobId: string; language: string; createdAt: string };

export type HelpRequest = {
  id: string;
  question: string;
  /** The question in English, when the parent asked in another language. */
  english?: string;
  language: string;
  status: "open" | "answered";
  answer: string;
  /** Name of the family member who asked. */
  from?: string;
  fromId?: string;
  /** Who first had the question on their screen, and who answered it. */
  seenBy?: string;
  answeredBy?: string;
  createdAt: string;
};
