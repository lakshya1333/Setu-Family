/** Add a language here, and its screen text in web/lib/strings.ts. Bulbul v3 covers more Indian languages. */
export const LANGUAGES = {
  "hi-IN": { name: "Hindi", write: "simple everyday Hindi in Devanagari script" },
  "en-IN": { name: "English", write: "simple Indian English" },
} as const;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_CODES = Object.keys(LANGUAGES) as [Language, ...Language[]];
