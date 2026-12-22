import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;

export function dbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL ?? process.env.POSTGRES_URL);
}

export function sql(): NeonQueryFunction<false, false> {
  if (!client) {
    const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
    if (!url) throw new Error("No database is connected to this deployment yet.");
    client = neon(url);
  }
  return client;
}

/** Creates the tables on first use, so there is no separate migration step to run. */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const q = sql();
      await q`create table if not exists app_config (key text primary key, value text not null)`;
      await q`create table if not exists approved_spots (id text primary key, data text not null, created_at timestamptz not null default now())`;
      await q`create table if not exists candidate_status (id text primary key, status text not null, updated_at timestamptz not null default now())`;
      await q`create table if not exists lookups (key text primary key, value text not null, saved_at timestamptz not null default now())`;
      await q`create table if not exists push_subscriptions (
        endpoint text primary key,
        p256dh text not null,
        auth text not null,
        home_lat double precision,
        home_lon double precision,
        min_quality text not null default 'average',
        sunrise boolean not null default false,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`;
      await q`create table if not exists ratings (
        id bigserial primary key,
        spot_id text not null,
        sunset_date date not null,
        rating text not null,
        observed_time text,
        predicted_time text,
        device_id text,
        created_at timestamptz not null default now()
      )`;
      await q`alter table ratings add column if not exists kind text not null default 'sunset'`;
      await q`create table if not exists sunrise_alerts_sent (endpoint text not null, sunrise_date date not null, sent_at timestamptz not null default now(), primary key (endpoint, sunrise_date))`;
      await q`create table if not exists spot_posts (id bigserial primary key, spot_id text not null, rating text, words text, name text, photo text, device_id text, hidden boolean not null default false, created_at timestamptz not null default now())`;
      await q`create table if not exists feedback (
        id bigserial primary key,
        message text not null,
        name text,
        screen text,
        device_id text,
        created_at timestamptz not null default now()
      )`;
      await q`create table if not exists spot_suggestions (
        id bigserial primary key,
        name text not null,
        notes text,
        suggested_by text,
        lat double precision,
        lon double precision,
        device_id text,
        status text not null default 'new',
        created_at timestamptz not null default now()
      )`;
      await q`alter table spot_suggestions add column if not exists park_lat double precision, add column if not exists park_lon double precision`;
      await q`create table if not exists alerts_sent (
        endpoint text not null,
        sunset_date date not null,
        spot_id text not null,
        level text not null,
        sent_at timestamptz not null default now(),
        primary key (endpoint, sunset_date)
      )`;
      await q`create table if not exists forecast_log (
        sunset_date date not null,
        home_lat double precision not null,
        home_lon double precision not null,
        score integer not null,
        level text not null,
        factors text not null,
        logged_at timestamptz not null default now(),
        primary key (sunset_date, home_lat, home_lon)
      )`;
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}
