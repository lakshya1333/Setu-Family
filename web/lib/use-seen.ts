"use client";
import { useEffect, useRef } from "react";
import { api } from "./api";
import { useSession } from "./session";

/** Tells the person who asked that someone has their question on screen. Never for a hidden tab or a demo visitor. */
export function useSeen(ids: string[]) {
  const signedIn = useSession()?.signedIn;
  const told = useRef(new Set<string>());
  const key = ids.join();
  useEffect(() => {
    if (!signedIn) return;
    const tell = () => {
      const fresh = key.split(",").filter((id) => id && !told.current.has(id));
      if (!fresh.length || document.visibilityState !== "visible") return;
      fresh.forEach((id) => told.current.add(id));
      api("/requests/seen", "POST", { ids: fresh }).catch(() => fresh.forEach((id) => told.current.delete(id)));
    };
    tell();
    document.addEventListener("visibilitychange", tell);
    return () => document.removeEventListener("visibilitychange", tell);
  }, [key, signedIn]);
}
