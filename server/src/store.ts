import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import type { Item } from "./types.js";

export interface Store {
  kind: "postgres" | "file";
  list(): Promise<Item[]>;
  add(items: Item[]): Promise<number>;
  update(id: string, patch: Partial<Pick<Item, "status" | "dueDate">>): Promise<Item | null>;
  clear(): Promise<void>;
}

/** The same message and type imported twice is one item. */
const fingerprint = (i: Item) => `${i.type}|${i.source.sender}|${i.source.at}|${i.quote}`;

export function fileStore(file: string): Store {
  let queue: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<Item[]> => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  };
  const change = <T>(fn: (items: Item[]) => { items: Item[]; result: T }): Promise<T> => {
    const run = queue.then(async () => {
      const { items, result } = fn(await read());
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file + ".tmp", JSON.stringify(items, null, 2));
      await rename(file + ".tmp", file);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  };
  return {
    kind: "file",
    list: read,
    add: (incoming) =>
      change((items) => {
        const seen = new Set(items.map(fingerprint));
        const fresh = incoming.filter((i) => !seen.has(fingerprint(i)) && seen.add(fingerprint(i)));
        return { items: [...items, ...fresh], result: fresh.length };
      }),
    update: (id, patch) =>
      change((items) => {
        const item = items.find((i) => i.id === id);
        if (item) Object.assign(item, patch);
        return { items, result: item ?? null };
      }),
    clear: () => change(() => ({ items: [], result: undefined })),
  };
}

export async function postgresStore(url: string): Promise<Store> {
  const pool = new pg.Pool({ connectionString: url });
  await pool.query(`create table if not exists items (
    id uuid primary key, fingerprint text unique not null, data jsonb not null, created_at timestamptz default now())`);
  // Supabase exposes public tables over its REST API; row level security with no policy closes that door.
  await pool.query("alter table items enable row level security");
  return {
    kind: "postgres",
    async list() {
      return (await pool.query("select data from items order by created_at")).rows.map((r) => r.data as Item);
    },
    async add(items) {
      let added = 0;
      for (const i of items) {
        const res = await pool.query("insert into items (id, fingerprint, data) values ($1,$2,$3) on conflict do nothing", [i.id, fingerprint(i), i]);
        added += res.rowCount ?? 0;
      }
      return added;
    },
    async update(id, patch) {
      const res = await pool.query("update items set data = data || $2::jsonb where id = $1 returning data", [id, patch]);
      return (res.rows[0]?.data as Item) ?? null;
    },
    async clear() {
      await pool.query("delete from items");
    },
  };
}
