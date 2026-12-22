import { dbConfigured, ensureSchema, sql } from "./db";

const memory = new Map<string, unknown>();

async function read<T>(key: string, maxAgeDays?: number): Promise<T | null> {
  if (!dbConfigured()) return null;
  try {
    const rows = maxAgeDays == null ? await sql()`select value from lookups where key = ${key}` : await sql()`select value from lookups where key = ${key} and saved_at > now() - make_interval(days => ${maxAgeDays})`;
    return rows.length ? (JSON.parse(rows[0].value as string) as T) : null;
  } catch {
    return null;
  }
}

async function write(key: string, value: unknown) {
  if (!dbConfigured()) return;
  try {
    await ensureSchema();
    await sql()`insert into lookups (key, value) values (${key}, ${JSON.stringify(value)}) on conflict (key) do update set value = excluded.value, saved_at = now()`;
  } catch {
    // Not being able to save only means asking again next time.
  }
}

/**
 * Look something up once and keep it. After `maxAgeDays` it is looked up again,
 * but if that fails the last good answer is used, however old.
 */
export async function lookUpOnce<T>(key: string, load: () => Promise<T | null>, maxAgeDays?: number): Promise<T | null> {
  if (memory.has(key)) return memory.get(key) as T;
  const kept = await read<T>(key, maxAgeDays);
  if (kept !== null) {
    memory.set(key, kept);
    return kept;
  }
  const fresh = await load();
  if (fresh !== null) {
    memory.set(key, fresh);
    await write(key, fresh);
    return fresh;
  }
  return maxAgeDays == null ? null : read<T>(key);
}
