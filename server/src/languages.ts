/** Add a language here, and its screen text in web/lib/strings.ts. These are the ones Bulbul v3 can speak. */
export const LANGUAGES = {
  "hi-IN": { name: "Hindi", write: "simple everyday Hindi in Devanagari script" },
  "bn-IN": { name: "Bengali", write: "simple everyday Bengali in Bengali script" },
  "ta-IN": { name: "Tamil", write: "simple everyday Tamil in Tamil script" },
  "te-IN": { name: "Telugu", write: "simple everyday Telugu in Telugu script" },
  "mr-IN": { name: "Marathi", write: "simple everyday Marathi in Devanagari script" },
  "gu-IN": { name: "Gujarati", write: "simple everyday Gujarati in Gujarati script" },
  "kn-IN": { name: "Kannada", write: "simple everyday Kannada in Kannada script" },
  "ml-IN": { name: "Malayalam", write: "simple everyday Malayalam in Malayalam script" },
  "pa-IN": { name: "Punjabi", write: "simple everyday Punjabi in Gurmukhi script" },
  "od-IN": { name: "Odia", write: "simple everyday Odia in Odia script" },
  "en-IN": { name: "English", write: "simple Indian English" },
} as const;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_CODES = Object.keys(LANGUAGES) as [Language, ...Language[]];
