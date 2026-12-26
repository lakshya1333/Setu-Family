# SetuFamily

**Maa ki baat, chat mein khoye nahi.** No parent's message gets buried.

Parents ask for help by voice in Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia or English. Children import a WhatsApp chat export, and Setu finds unanswered questions, promises and dates, shows the original message for each, and keeps them in a family inbox.

## Run it

You need Node.js 20 or newer.

```
npm install
copy .env.example .env      (macOS/Linux: cp .env.example .env)
```

Open `.env` and paste your key after `SARVAM_API_KEY=`. Then:

```
npm run check:sarvam        one real Sarvam run on the sample chat
npm run dev                 open http://localhost:3000
```

On the Import page, upload `samples/sharma-family.txt` (an invented family).

## How Sarvam is used

Sarvam 105B, `sarvam-105b-conversations` (`server/src/extract.ts`):

1. Reads the chat in overlapping parts and returns structured JSON.
2. Checks, in a second pass, whether open questions were answered later.

Code rejects any item or answer whose quote is not really in the cited message. Speaker and time always come from the chat file, never from the model.

Voice assistant, on the parent screen (`/parent`):

1. Saaras (`saaras:v4`) turns the parent's speech into text.
2. Sarvam 105B answers only from the family's guides. If no guide fits, it offers to ask the child.
3. Bulbul (`bulbul:v3`) speaks the answer.

Read a paper: the parent photographs a bill or letter. Sarvam Vision reads it and Sarvam 105B explains it aloud. An amount or date is shown only if it appears in the words read from the paper. The photo is sent to Sarvam and is not stored.

Translation: Sarvam Translate (`mayura:v1`) shows the child the parent's question in English and turns an English reply into the parent's language.

Scam warning: Sarvam Prism (`/v2/systemone`) checks each parent question and photographed paper. When it judges a likely fraud, the parent is told not to share an OTP or send money. No warning does not mean something is safe.

Spoken replies: the child can speak a reply or a guide with Sarvam Dictate (`/v2/dictate`).

Reply drafts: an open-weight model (Gemma) on Sarvam Token Factory suggests a reply to a parent's message. The child edits and copies it. Setu sends nothing.

Before you call: one screen per person with their unanswered questions, your promises and upcoming dates, built only from saved items. Bulbul can read it aloud. The call button opens the phone's dialler; the number stays in the browser.

A child's reply to a question is saved as a guide, so the next ask is answered at once.

## Try the voice loop

1. Open Guides and add the example guides.
2. Open the parent screen, tap the microphone and ask "TV par Netflix kaise chalega?"
3. Ask something with no guide, send it to your child, then answer it on the Guides page.

The microphone works on `localhost` or over HTTPS, so testing on a phone needs a deployed link.

## Privacy

- Nothing is sent to Sarvam until you press "Send to Sarvam and read".
- Card, Aadhaar, OTP, PIN and password patterns are hidden first. This is pattern matching and can miss things.
- Items are saved only after you confirm them, and all data can be deleted.
- On the parent screen, the recording and question are sent to Sarvam when the parent asks.
- There is no sign-in yet, so the API listens on this computer only. Do not put it on the internet.

## Code

- `web/` Next.js, TypeScript, Tailwind CSS, Motion, Lucide
- `server/` Express, TypeScript; PostgreSQL or a local file
- `npm test` runs the parser, redaction, evidence and API tests

## Accuracy

`npm run accuracy` sends 37 invented, hand-labelled Hinglish and Hindi messages through Sarvam and writes what was found, missed and wrongly listed to `server/eval/result.md`. The prompt was tuned against those, so `npm run accuracy:fresh` scores a second set that was not used for tuning (`server/eval/result-fresh.md`).

On 25 December 2026 the second set scored: 19 of 20 things to remember found, 19 of 20 listed items worth listing. It is a small, invented set written by the same authors as the prompt, not a measure of real family chats.

## Deploy (Render)

The repository includes `render.yaml`. In Render choose New, Blueprint, pick this repository and fill in:

- `SARVAM_API_KEY`
- `FAMILY_PASSCODE`, at least 8 characters
- `DATABASE_URL`, a Supabase "Session pooler" connection string. Without it, saved data is lost on every restart.

A deployed site asks for the family passcode and refuses to start without one. With `PUBLIC_DEMO=on`, visitors can also try it without the passcode: they get an invented family from a separate read-only store, can read the sample chat and ask the voice assistant, and cannot save, delete or upload. Demo use has its own daily limit. One deployment serves one family: everyone with the passcode sees the same data. Put only sample data on a site that others will try.
