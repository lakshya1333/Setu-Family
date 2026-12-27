"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

export type Relation = "mum" | "dad" | "son" | "daughter" | "grandparent" | "other";
export type Role = "owner" | "member" | "pending" | "none";
export type Me = { id: string; name: string; relation: Relation; role: Role; login: string; language: string; hasRecovery: boolean };
export type Session = { required: boolean; signedIn: boolean; demo: boolean; guest: boolean; user?: Me; family?: { name: string } | null };

export const RELATIONS: [Relation, string][] = [["son", "Son"], ["daughter", "Daughter"], ["mum", "Mum / माँ"], ["dad", "Dad / पापा"], ["grandparent", "Grandparent"], ["other", "Other family"]];
export const LANGUAGES: [string, string][] = [["en-IN", "English"], ["hi-IN", "हिंदी"], ["bn-IN", "বাংলা"], ["ta-IN", "தமிழ்"], ["te-IN", "తెలుగు"], ["mr-IN", "मराठी"], ["gu-IN", "ગુજરાતી"], ["kn-IN", "ಕನ್ನಡ"], ["ml-IN", "മലയാളം"], ["pa-IN", "ਪੰਜਾਬੀ"], ["od-IN", "ଓଡ଼ିଆ"]];

/** Accepts a whole invite link or just the code in it. */
export const inviteCode = (typed: string) => typed.match(/[?&]code=([\w-]+)/)?.[1] ?? typed.trim();

/** Parents and grandparents start on their own simple screen. */
export const homeFor = (s: Pick<Session, "user">) =>
  s.user?.role !== "owner" && s.user?.role !== "member" ? "/family" : ["mum", "dad", "grandparent"].includes(s.user.relation) ? "/parent" : "/";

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
