# SetuFamily

**Maa ki baat, chat mein khoye nahi.** No parent's message gets buried.

Import a WhatsApp chat export. Setu finds unanswered questions, promises and dates, shows the original message for each, and keeps them in a family inbox.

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

Saaras (speech-to-text) and Bulbul (text-to-speech) arrive with the voice assistant in the next phase.

## Privacy

- Nothing is sent to Sarvam until you press "Send to Sarvam and read".
- Card, Aadhaar, OTP, PIN and password patterns are hidden first. This is pattern matching and can miss things.
- Items are saved only after you confirm them, and can all be deleted.
- There is no sign-in yet, so the API listens on this computer only. Do not put it on the internet.

## Code

- `web/` Next.js, TypeScript, Tailwind CSS, Motion, Lucide
- `server/` Express, TypeScript; PostgreSQL or a local file
- `npm test` runs the parser, redaction, evidence and API tests
