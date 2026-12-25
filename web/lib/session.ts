"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

export type Session = { required: boolean; signedIn: boolean; demo: boolean; guest: boolean };

let cached: Promise<Session> | null = null;
export function getSession() {
  cached ??= api<Omit<Session, "guest">>("/session")
    .then((s) => ({ ...s, guest: s.demo && !s.signedIn }))
    .catch((e) => {
      cached = null;
      throw e;
    });
  return cached;
}

/** null until the server has said who this is. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    getSession().then(setSession).catch(() => {});
  }, []);
  return session;
}
