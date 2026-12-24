"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { Item } from "./types";

export function useItems() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    api<Item[]>("/items").then(setItems).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const patch = useCallback(async (id: string, change: Partial<Pick<Item, "status" | "dueDate">>) => {
    setError("");
    try {
      const saved = await api<Item>(`/items/${id}`, "PATCH", change);
      setItems((list) => list?.map((i) => (i.id === id ? saved : i)) ?? null);
    } catch (e) {
      setError(`That change was not saved. ${(e as Error).message}`);
    }
  }, []);

  return { items, error, load, patch };
}
