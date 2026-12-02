import "server-only";
import { sql } from "@/lib/db/client";

// Същият SQL като supabase/migrations/0005_marketing.sql (проверява се с тест)
export const MARKETING_DDL = `-- Абонати за имейли, опашка за изпращане (маркетинг и автоматични имейли)
create table if not exists subscribers (
  id                  uuid primary key default gen_random_uuid(),
  email               text not null unique,
  status              text not null default 'pending' check (status in ('pending','active','unsubscribed')),
  source              text not null default 'popup',
  consent_version     text not null,
  consent_text        text not null,
  consent_at          timestamptz not null default now(),
  consent_ip_hash     text,
  confirm_token_hash  text unique,
  confirm_expires_at  timestamptz,
  confirmed_at        timestamptz,
  unsub_token         text not null unique,
  unsubscribed_at     timestamptz,
  discount_code       text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists subscribers_status_idx on subscribers (status, created_at desc);

create table if not exists email_queue (
  id             bigint generated always as identity primary key,
  to_email       text not null,
  subscriber_id  uuid references subscribers(id) on delete cascade,
  template       text not null,
  subject        text not null,
  html           text not null,
  marketing      boolean not null default true,   -- маркетинговите се пращат само на активни абонати
  status         text not null default 'pending' check (status in ('pending','sending','sent','failed','cancelled')),
  send_after     timestamptz not null default now(),
  attempts       int not null default 0,
  last_error     text,
  sent_at        timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists email_queue_due_idx on email_queue (status, send_after);

do $$
declare t text;
begin
  foreach t in array array['subscribers','email_queue'] loop
    execute format('alter table %I enable row level security', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke all on table public.%I from anon', t); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('revoke all on table public.%I from authenticated', t); end if;
  end loop;
  drop trigger if exists subscribers_touch on subscribers;
  create trigger subscribers_touch before update on subscribers for each row execute function touch_updated_at();
end $$;
`;

let ready = false;
// Таблиците се създават при първо ползване, ако миграцията още не е пускана
export async function ensureMarketingTables() {
  if (ready) return;
  await sql().unsafe(MARKETING_DDL);
  ready = true;
}
