import Link from "next/link";

export function DemoNote() {
  return (
    <p lang="en" className="my-4 rounded-lg bg-amber/35 px-4 py-3 text-sm">
      Public demo with a made-up family. Nothing you do here is saved. <Link href="/register" className="font-semibold underline">Create your family</Link> or <Link href="/login" className="font-semibold underline">sign in</Link>.
    </p>
  );
}
