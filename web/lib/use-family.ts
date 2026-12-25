"use client";
import { useCallback, useEffect, useState } from "react";
import type { Guide, HelpRequest } from "../../server/src/types";
import { api } from "./api";
export type { Guide, HelpRequest };

/** Guides and help requests, refreshed so a reply appears on the other screen. */
export function useFamily() {
  const [data, setData] = useState<{ guides: Guide[]; requests: HelpRequest[] } | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const [guides, requests] = await Promise.all([api<Guide[]>("/guides"), api<HelpRequest[]>("/requests")]);
      setData({ guides, requests });
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, [load]);
  return { data, error, load };
}
