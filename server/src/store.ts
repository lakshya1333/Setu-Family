import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import type { Item } from "./types.js";

export interface Store {
  kind: "postgres" | "file";
  list(): Promise<Item[]>;
  add(items: Item[]): Promise<number>;
  update(id: string, patch: Partial<Pick<Item, "status" | "dueDate">>): Promise<Item | null>;
  /** Guides, help requests and video messages, oldest first. */
  docs<T extends { id: string }>(kind: DocKind): Promise<T[]>;
  putDoc<T extends { id: string }>(kind: DocKind, doc: T): Promise<void>;
  removeDoc(kind: DocKind, id: string): Promise<void>;
  /** Deletes everything: items, guides and help requests. */
  clear(): Promise<void>;
}

export type DocKind = "guide" | "request" | "message";
type Doc = { kind: DocKind; id: string; data: { id: string } };

/** The same message and type imported twice is one item. */
const fingerprint = (i: Item) => `${i.type}|${i.source.sender}|${i.source.at}|${i.quote}`;

export function fileStore(file: string): Store {
  let queue: Promise<unknown> = Promise.resolve();
  const docsFile = path.join(path.dirname(file), "docs.json");
  const load = async <T>(from: string): Promise<T[]> => {
    try {
      return JSON.parse(await readFile(from, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  };
  const read = () => load<Item>(file);
  // Writes run one at a time so two requests cannot overwrite each other.
  const write = <R, T>(to: string, fn: (rows: R[]) => { rows: R[]; result: T }): Promise<T> => {
    const run = queue.then(async () => {
      const { rows, result } = fn(await load<R>(to));
      await mkdir(path.dirname(to), { recursive: true });
      await writeFile(to + ".tmp", JSON.stringify(rows, null, 2));
      await rename(to + ".tmp", to);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  };
  const change = <T>(fn: (items: Item[]) => { items: Item[]; result: T }) =>
    write<Item, T>(file, (rows) => {
      const { items, result } = fn(rows);
      return { rows: items, result };
    });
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
    async docs<T extends { id: string }>(kind: DocKind) {
      return (await load<Doc>(docsFile)).filter((d) => d.kind === kind).map((d) => d.data as T);
    },
    putDoc: (kind, data) =>
      write<Doc, void>(docsFile, (rows) => {
        const at = rows.findIndex((d) => d.kind === kind && d.id === data.id);
        const next = { kind, id: data.id, data };
        return { rows: at < 0 ? [...rows, next] : rows.map((d, i) => (i === at ? next : d)), result: undefined };
      }),
    removeDoc: (kind, id) => write<Doc, void>(docsFile, (rows) => ({ rows: rows.filter((d) => !(d.kind === kind && d.id === id)), result: undefined })),
    async clear() {
      await change(() => ({ items: [], result: undefined }));
      await write<Doc, void>(docsFile, () => ({ rows: [], result: undefined }));
    },
  };
}

export async function postgresStore(url: string): Promise<Store> {
  const pool = new pg.Pool({ connectionString: url });
  await pool.query(`create table if not exists items (
    id uuid primary key, fingerprint text unique not null, data jsonb not null, created_at timestamptz default now())`);
  // Supabase exposes public tables over its REST API; row level security with no policy closes that door.
  await pool.query("alter table items enable row level security");
  await pool.query(`create table if not exists docs (
    id uuid primary key, kind text not null, data jsonb not null, created_at timestamptz default now())`);
  await pool.query("alter table docs enable row level security");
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
    async docs<T extends { id: string }>(kind: DocKind) {
      return (await pool.query("select data from docs where kind = $1 order by created_at", [kind])).rows.map((r) => r.data as T);
    },
    async putDoc(kind, doc) {
      await pool.query("insert into docs (id, kind, data) values ($1,$2,$3) on conflict (id) do update set data = excluded.data", [doc.id, kind, doc]);
    },
    async removeDoc(kind, id) {
      await pool.query("delete from docs where kind = $1 and id = $2", [kind, id]);
    },
    async clear() {
      await pool.query("delete from docs");
      await pool.query("delete from items");
    },
  };
}
