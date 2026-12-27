/** Small record storage for people, families and sessions: a JSON file locally, one Postgres table when deployed. */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type pg from "pg";

export type Kind = "user" | "family" | "session";
export type Row = { id: string };

export interface Records {
  get<T extends Row>(kind: Kind, id: string): Promise<T | null>;
  /** Every record of this kind whose field equals the value. */
  find<T extends Row>(kind: Kind, field: keyof T & string, value: string): Promise<T[]>;
  /** False when another record already holds this sign-in name or invite code. */
  put<T extends Row>(kind: Kind, row: T): Promise<boolean>;
  del(kind: Kind, id: string): Promise<void>;
}

/** Fields that must be unique within their kind. */
const UNIQUE: Partial<Record<Kind, string>> = { user: "login", family: "code" };

export function fileRecords(file: string): Records {
  type All = Partial<Record<Kind, Record<string, Row & Record<string, unknown>>>>;
  let queue: Promise<unknown> = Promise.resolve();
  const load = async (): Promise<All> => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw e;
    }
  };
  // One operation at a time, so two sign-ups cannot take the same name.
  const locked = <T>(fn: (all: All) => T | Promise<T>): Promise<T> => {
    const run = queue.then(async () => fn(await load()));
    queue = run.catch(() => {});
    return run;
  };
  const save = async (all: All) => {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file + ".tmp", JSON.stringify(all), { mode: 0o600 });
    await rename(file + ".tmp", file);
  };
  return {
    get: (kind, id) => locked((all) => (Object.hasOwn(all[kind] ?? {}, id) ? (all[kind]![id] as never) : null)),
    find: (kind, field, value) => locked((all) => Object.values(all[kind] ?? {}).filter((r) => r[field] === value) as never),
    put: (kind, row) =>
      locked(async (all) => {
        const rows = (all[kind] ??= {});
        const key = UNIQUE[kind];
        const value = key && (row as unknown as Record<string, unknown>)[key];
        if (value && Object.values(rows).some((r) => r.id !== row.id && r[key!] === value)) return false;
        rows[row.id] = row as never;
        await save(all);
        return true;
      }),
    del: (kind, id) =>
      locked(async (all) => {
        delete all[kind]?.[id];
        await save(all);
      }),
  };
}

export async function postgresRecords(pool: pg.Pool): Promise<Records> {
  await pool.query("create table if not exists accounts (kind text not null, id text not null, data jsonb not null, primary key (kind, id))");
  // Supabase exposes public tables over its REST API; row level security with no policy closes that door.
  await pool.query("alter table accounts enable row level security");
  for (const [kind, field] of Object.entries(UNIQUE)) await pool.query(`create unique index if not exists accounts_${kind}_${field} on accounts ((data->>'${field}')) where kind = '${kind}'`);
  return {
    async get(kind, id) {
      return (await pool.query("select data from accounts where kind = $1 and id = $2", [kind, id])).rows[0]?.data ?? null;
    },
    async find(kind, field, value) {
      return (await pool.query("select data from accounts where kind = $1 and data->>$2 = $3", [kind, field, value])).rows.map((r) => r.data);
    },
    async put(kind, row) {
      try {
        await pool.query("insert into accounts (kind, id, data) values ($1,$2,$3) on conflict (kind, id) do update set data = excluded.data", [kind, row.id, row]);
        return true;
      } catch (e) {
        if ((e as { code?: string }).code === "23505") return false;
        throw e;
      }
    },
    async del(kind, id) {
      await pool.query("delete from accounts where kind = $1 and id = $2", [kind, id]);
    },
  };
}
