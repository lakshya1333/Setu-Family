/** What public demo visitors see. Read-only, and holds nothing of any real family. */
import { SAMPLE_GUIDES } from "./sample-guides.js";
import type { Store } from "./store.js";

export function sampleStore(): Store {
  const guides = SAMPLE_GUIDES.map((g, i) => ({ ...g, id: `00000000-0000-4000-8000-00000000000${i + 1}`, updatedAt: "2026-12-25T00:00:00.000Z" }));
  const readOnly = async (): Promise<never> => {
    throw new Error("The demo cannot be changed.");
  };
  return {
    kind: "file",
    list: async () => [],
    docs: async <T extends { id: string }>(kind: string) => (kind === "guide" ? guides : []) as unknown as T[],
    add: readOnly,
    update: readOnly,
    putDoc: readOnly,
    removeDoc: readOnly,
    clear: readOnly,
  };
}
