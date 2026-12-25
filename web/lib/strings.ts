import type { Language } from "../../server/src/languages";
export type { Language };

/** Parent screen text. A new language needs one entry here and one in server/src/languages.ts. */
export const STRINGS = {
  "hi-IN": {
    label: "हिंदी", greeting: "नमस्ते", ask: "पूछिए", guides: "मेरे निर्देश", mine: "मेरे सवाल",
    tap: "बोलने के लिए दबाइए", listening: "बोलिए। पूरा होने पर दबाइए", hearing: "आपकी आवाज़ समझ रहा हूँ", thinking: "जवाब ढूँढ रहा हूँ",
    youAsked: "आपने पूछा", play: "जवाब सुनिए", stop: "रोकिए", again: "दूसरा सवाल पूछिए", type: "या यहाँ लिखिए", send: "भेजिए",
    unknown: "इसका जवाब मेरे पास नहीं है।", askChild: "बच्चे से पूछिए", sent: "आपका सवाल भेज दिया गया है।", waiting: "जवाब का इंतज़ार है", answered: "जवाब आ गया",
    noGuides: "अभी कोई निर्देश नहीं है।", noRequests: "आपने अभी कोई सवाल नहीं भेजा।", micBlocked: "माइक की अनुमति नहीं मिली। अनुमति दीजिए या सवाल लिखिए।", retry: "फिर कोशिश करें", from: "इस निर्देश से",
  },
  "en-IN": {
    label: "English", greeting: "Namaste", ask: "Ask", guides: "My guides", mine: "My questions",
    tap: "Tap and speak", listening: "Listening. Tap when you finish", hearing: "Understanding your voice", thinking: "Looking for the answer",
    youAsked: "You asked", play: "Listen to the answer", stop: "Stop", again: "Ask another question", type: "Or type it here", send: "Send",
    unknown: "I do not know this one.", askChild: "Ask my child", sent: "Your question has been sent.", waiting: "Waiting for a reply", answered: "Answered",
    noGuides: "No guides yet.", noRequests: "You have not sent any questions.", micBlocked: "The microphone is blocked. Allow it, or type your question.", retry: "Try again", from: "From the guide",
  },
} satisfies Record<Language, Record<string, string>>;
