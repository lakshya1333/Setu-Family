import Link from "next/link";

export const metadata = { title: "Privacy - SetuFamily" };

const SECTIONS: [string, string[]][] = [
  ["What is stored", [
    "Your name, your place in the family, your language, and the email or mobile number you sign in with.",
    "Your password, and your recovery code if you make one, only as scrambled fingerprints (salted scrypt hashes). Nobody can read them back.",
    "What your family saves: the items you keep from an imported chat with a few messages around each one, guides, questions and replies.",
    "For video messages, only the job number. Sarvam holds the video.",
  ]],
  ["What is not stored", [
    "The full chat file, photos of bills or letters, and voice recordings. Talk to Setu calls are different: see below.",
    "Bank passwords, PINs and OTPs. Never add them. Patterns that look like them are hidden before anything is sent.",
  ]],
  ["Talk to Setu calls", [
    "Your voice goes straight to Sarvam, so nothing is hidden first. Do not say a password, PIN or OTP.",
    "Sarvam may keep the transcript and recording of the call, and whoever runs this Setu site can open them there.",
  ]],
  ["Who can see it", [
    "Members of your family on Setu, and no other family. The owner approves each new member.",
    "Whoever runs this Setu site has access to its database. Items are not end-to-end encrypted.",
    "Sarvam, the Indian AI service Setu uses, receives the text, audio, images and video you ask it to read.",
  ]],
  ["Your choices", [
    "Download your family's data, leave the family, or delete your account from the Family page.",
    "The owner can delete everything the family has saved. When the last member leaves, it is deleted automatically.",
    "One sign-in cookie is used. There are no adverts or tracking cookies.",
  ]],
];

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/" className="text-sm underline">Back to SetuFamily</Link>
      <h1 className="mt-4 font-serif text-4xl">What Setu stores and who can see it</h1>
      {SECTIONS.map(([title, lines]) => (
        <section key={title} className="mt-7">
          <h2 className="font-serif text-2xl">{title}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        </section>
      ))}
    </main>
  );
}
