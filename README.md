# SetuFamily

**Maa ki baat, chat mein khoye nahi.** No parent's message gets buried.

### [Open the live demo →](https://setufamily.thelakshya.me)

No account needed. It runs on a made-up family. Backup address: https://setu-family.onrender.com

![SetuFamily on a phone: who is still waiting, the parent screen in Hindi, and the list to check before calling](docs/banner.jpg)

## The problem

Mum writes "dawai khatam ho gayi, kab mangwaoge?" in the family group. Forwards pile on top. Everyone reads it, and everyone thinks someone else replied.

At home she also needs help: the TV will not connect, a bill is hard to read, or a caller wants an OTP. Her child is at work.

Setu (सेतु, "bridge") works both sides of that gap.

| For the child | For the parent |
| --- | --- |
| See who is still waiting, and for how long | Ask out loud in any of 11 languages |
| Turn a chat export into questions, promises and dates | Photograph a bill and hear the amount and last date |
| Check the list before calling home | Get warned about OTP and money scams |
| Send a video that arrives dubbed, in your own voice | Ask your child when no guide has the answer |

## Try it in two minutes

1. Open the [live demo](https://setufamily.thelakshya.me). Watch the short intro or skip it.
2. **Inbox:** the longer a question waits, the deeper it sinks under the bridge. On one, press **Suggest a reply**.
3. **Import:** press **Read the sample family chat** and watch Sarvam read it.
4. **Parent** (top right): ask "TV mein WiFi kaise lagayein?"
5. Type "Bank se call aaya, OTP bhejo bol rahe hain" to see the scam warning.
6. Press **Read a paper or bill** and photograph a made-up bill.
7. Press **Talk to Setu** for a live voice call about the three sample guides.
8. **Call:** see what to talk about before ringing Maa.

The site runs on a free server, so the first visit after a quiet spell can take a minute to wake.

## 11 Sarvam products, each with a job

| Product | What it does here | Code |
| --- | --- | --- |
| **Sarvam 105B** (`sarvam-105b-conversations`) | Reads the chat, checks which questions were answered, answers parents from guides, explains papers | [extract.ts](server/src/extract.ts), [assistant.ts](server/src/assistant.ts), [explain.ts](server/src/explain.ts) |
| **Saaras** (`saaras:v4`) | Turns the parent's speech into text | [voice.ts](server/src/voice.ts) |
| **Bulbul** (`bulbul:v3`) | Speaks answers, papers and the call list | [voice.ts](server/src/voice.ts) |
| **Sarvam Translate** (`mayura:v1`) | Translates the parent's question and the child's reply | [documents.ts](server/src/documents.ts) |
| **Document AI** | Reads photographed bills and letters | [documents.ts](server/src/documents.ts) |
| **Sarvam Prism** (`/v2/systemone`) | Judges whether a question or paper looks like a scam | [extras.ts](server/src/extras.ts) |
| **Dictate** (`/v2/dictate`) | The child speaks a reply or a guide | [extras.ts](server/src/extras.ts) |
| **Content Studio** (dubbing API) | Dubs the child's video message into the parent's language | [dub.ts](server/src/dub.ts) |
| **Token Factory** (Gemma) | Drafts a reply for the child to edit | [extras.ts](server/src/extras.ts) |
| **Voice Agents** | A live call in which Setu talks a parent through a task | [talk.ts](server/src/talk.ts), [voice-agent.md](docs/voice-agent.md) |
| **Cowork** | Reads the sample family's waiting messages through our connector and drafts replies | [connector.ts](server/src/connector.ts) |

## How it stays honest

- An item or "answered later" is kept only if its quoted words really are in the cited message. Sender and time come from the chat file, never from the model.
- The assistant answers only from the family's guides. If none fits, it says it does not know.
- On a paper, an amount or date is shown only if it appears in the words read from it.
- A missing scam warning does not mean something is safe, and the app never says it is.
- Setu does not connect to WhatsApp, watch chats or send messages. It cannot tell whether a call happened.

## Everything it does

### For the child

- **Chat import.** Upload a WhatsApp chat export (`.txt` or `.zip`). Setu finds questions, requests, promises and dates, and checks whether each was answered later. You review the list before anything is saved.
- **Nobody left waiting.** Unanswered messages sink under the bridge, deeper the longer they wait. Answer one and it rises and crosses.
- **Family inbox.** Every item shows the original message, who sent it and when, with the surrounding chat one tap away. Mark it done, reschedule it or dismiss it.
- **Promises.** What you said you would do, with dates.
- **Before you call.** One screen per person: questions still waiting, your promises, dates to check. It can be read aloud, and the call button opens your dialler.
- **Video messages.** Record up to 30 seconds. The parent watches it dubbed into their language, in your voice, on a **Videos** tab of its own, and can remove it from their phone without using the microphone.
- **Replies.** Get a suggested reply or speak your own, edit it, and copy it into your chat. Setu sends nothing.
- **Family guides.** Write the steps for things at home once. The parent's assistant answers from them.

### For the parent

- **One big microphone.** Ask in your own language and hear the answer.
- **11 languages.** Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia and English.
- **Ask my child.** When no guide fits, the question goes to the child. It arrives with an English translation, and the reply comes back in the parent's language and is saved as a new guide.
- **Where is my question?** A small bridge shows it sent, seen and answered, with the name of who saw it.
- **Read a paper.** Photograph a bill or letter and hear what it is, the amount and the last date.
- **Scam warning.** A likely fraud is flagged in the parent's language: do not share an OTP or send money.

### Accounts and privacy

- Any number of families, each seeing only its own data.
- Invite by link (one tap to share on WhatsApp), owner approval for every new member, and links that expire after 7 days.
- An optional one-time recovery code for a forgotten password.
- Change your details, leave, delete your account, or download the family's data.

### Connector for agents

`/api/mcp` is a read-only MCP connector with two tools, `waiting_messages` and `family_guides`. Add `https://setufamily.thelakshya.me/api/mcp` as a custom connector in an agent workspace such as Sarvam Cowork. It serves the invented sample family only.

### Talk to Setu

On the parent screen, **Talk to Setu** starts a live Hindi or English call with a Sarvam Voice Agent. It walks through three sample guides one step at a time and warns about OTP scams. Instructions and settings: [docs/voice-agent.md](docs/voice-agent.md).

## Your own family

1. Choose **Start a family**, give it a name and create your sign-in.
2. Send the invite link to your relatives, on WhatsApp or anywhere else.
3. A relative opens the link, sees whose family it is and signs up.
4. You **approve** them. Only then can they see anything, and their screen lets them in by itself.

## How it fits together

```mermaid
flowchart LR
  C[Child's phone] --> W[Next.js]
  P[Parent's phone] --> W
  W -->|/api| S[Express server]
  S --> A[Sarvam APIs]
  S --> D[(PostgreSQL or local file)]
  K[Sarvam Cowork] -->|read-only MCP| S
  P -.live voice call.-> V[Sarvam Voice Agent]
```

The Sarvam keys stay on the server. The browser never sees them. A live call uses a short-lived link that the server asks Sarvam for.

## Privacy and safety

- A chat is sent to Sarvam only after you press the button to send it. Items are saved only after you confirm them, and all data can be deleted.
- Card numbers, Aadhaar numbers, OTPs, PINs and passwords are hidden from chat text before it is sent. This is pattern matching and can miss things.
- A video message is sent to Sarvam, which clones the speaker's voice to dub it. Setu keeps only the job number. Removing a message in Setu does not delete Sarvam's copy. Signed-in family members only, never in the public demo.
- Recordings and photos are sent to Sarvam to be read, and Setu does not store them. A photo cannot be masked before Sarvam reads it, so do not photograph cards or passwords.
- A **Talk to Setu** call streams the microphone straight to Sarvam, so numbers said aloud are not masked. Sarvam may keep the transcript and recording in the workspace of whoever runs the site. The screen says so, and the agent is told never to ask for a password or OTP.
- Phone numbers typed on the Call screen stay in that browser.
- Passwords and recovery codes are stored only as salted scrypt hashes. Sessions are random tokens kept in an HttpOnly cookie and can be ended from the server. Repeated wrong tries are slowed down.
- Every database query for family data names the family. A test signs up two families and checks that neither can read or change the other's data.
- Data is not end-to-end encrypted: whoever runs the site can read the database.
- Email addresses and mobile numbers are not verified, because no email or SMS service is connected.
- Public demo visitors use a separate read-only store with invented data. They cannot save or delete, and have their own usage limits.

## Tests and accuracy

```bash
npm test                  # parser, redaction, evidence, accounts, family isolation, demo and Sarvam client tests
npm run accuracy          # 37 hand-labelled messages used while tuning
npm run accuracy:fresh    # 33 messages not used for tuning
```

Results from 25 December 2026:

| Set | Found | Listed items worth listing |
| --- | --- | --- |
| Used for tuning ([result.md](server/eval/result.md)) | 91% (21 of 23) | 88% (21 of 24) |
| Not used for tuning ([result-fresh.md](server/eval/result-fresh.md)) | 95% (19 of 20) | 95% (19 of 20) |

Both sets are small, invented Hinglish and Hindi, written by the same authors as the prompt. They are not a measure of real family chats.

## Limits

- Screen text in languages other than Hindi and English still needs a check by native speakers.
- One import reads the latest 600 messages.
- One account belongs to one family at a time.
- Usage and sign-in limits are counted in memory, so they reset when the server restarts and assume one server.
- A voice recording is at most about 28 seconds.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer and a Sarvam API key from the [Sarvam dashboard](https://dashboard.sarvam.ai).

**1. Get the code and install**

```bash
git clone https://github.com/lakshya1333/Setu-Family.git
cd Setu-Family
npm install
```

**2. Add your key**

```bash
cp .env.example .env        # Windows Command Prompt: copy .env.example .env
```

Open `.env` and paste your key after `SARVAM_API_KEY=`. The other settings can stay empty on your own computer.

**3. Check the key and start**

```bash
npm run check:sarvam        # one real Sarvam run on the sample chat
npm run dev                 # then open http://localhost:3000/register
```

**4. Try your own run**

Choose **Start a new family** and create a sign-in. On **Import**, upload `samples/sharma-family.txt`, an invented family. On **Guides**, add the example guides, then open the parent screen.

The microphone works on `localhost` or over HTTPS, so testing voice on a phone needs a deployed link.

### Settings

| Name | Needed | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | All Sarvam calls |
| `DATABASE_URL` | When deployed | PostgreSQL (for Supabase use the "Session pooler" string). Empty means local files |
| `PUBLIC_DEMO` | No | `on` lets visitors try a made-up family without an account |
| `FAMILY_DAILY_LIMIT` | No | Daily Sarvam allowance for each family (default 150) |
| `SARVAM_DAILY_LIMIT` | No | Daily Sarvam allowance for all families together (default 600) |
| `DEMO_DAILY_LIMIT` | No | Daily Sarvam allowance for demo visitors (default 200) |
| `SIGNUPS_PER_DAY` | No | Most new accounts in a day (default 100) |

## Deploy on Render

The repository includes `render.yaml`. In Render choose **New**, **Blueprint**, pick your copy of this repository and fill in `SARVAM_API_KEY` and `DATABASE_URL`. **Talk to Setu** also uses `SARVAM_AGENT_API_KEY` if your Voice Agents key is different, and `SARVAM_AGENT_ORG`, `SARVAM_AGENT_WORKSPACE` and `SARVAM_AGENT_ID` to point at your own agent. Without a database, accounts and saved data are lost on every restart. For a custom domain also set `APP_ORIGIN`.

## Project layout

```
web/       Next.js, TypeScript, Tailwind CSS, Motion
server/    Express, TypeScript; PostgreSQL or a local file
samples/   an invented WhatsApp chat
```

Built for the Sarvam Year-End Hackathon, December 2026.
