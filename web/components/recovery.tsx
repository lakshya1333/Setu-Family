"use client";
import { useState } from "react";
import { Button } from "./ui";

/** Shown once: the only way back in if the password is forgotten. */
export function RecoveryCode({ code, onDone }: { code: string; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <p className="mt-3 text-[15px]">Write this recovery code down and keep it safe. If you forget your password, it is the only way back in. It is shown once.</p>
      <p className="mt-4 rounded-lg bg-cream p-4 text-center font-mono text-xl tracking-wider select-all">{code}</p>
      <Button variant="secondary" className="mt-3 w-full" onClick={() => navigator.clipboard.writeText(code).then(() => setSaved(true)).catch(() => {})}>{saved ? "Copied" : "Copy code"}</Button>
      <Button className="mt-2 min-h-12 w-full" onClick={onDone}>I have saved it</Button>
    </>
  );
}
