import "server-only";
import { sql } from "@/lib/db/client";

// Същият SQL като supabase/migrations/0007_accounts.sql (проверява се с тест)
export const ACCOUNTS_DDL = `-- Клиентски акаунти: вход с линк по имейл (без парола), запазени адреси
create table if not exists accounts (
  id             uuid primary key default gen_random_uuid(),
  email          text not null unique,
  first_name     text not null default '',
  last_name      text not null default '',
  phone          text not null default '',
  created_at     timestamptz not null default now(),
  last_login_at  timestamptz
);

create table if not exists account_links (
  token_hash  text primary key,
  email       text not null,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists account_links_email_idx on account_links (email, created_at desc);

create table if not exists account_sessions (
  token_hash  text primary key,
  account_id  uuid not null references accounts(id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);
create index if not exists account_sessions_account_idx on account_sessions (account_id);

create table if not exists account_addresses (
  id             uuid primary key default gen_random_uuid(),
  account_id     uuid not null references accounts(id) on delete cascade,
  carrier        text not null check (carrier in ('econt','speedy')),
  delivery_type  text not null check (delivery_type in ('office','address')),
  office_code    text not null default '',
  office_name    text not null default '',
  city           text not null default '',
  postcode       text not null default '',
  address        text not null default '',
  address_note   text not null default '',
  created_at     timestamptz not null default now()
);
create index if not exists account_addresses_account_idx on account_addresses (account_id);

do $$
declare t text;
begin
  foreach t in array array['accounts','account_links','account_sessions','account_addresses'] loop
    execute format('alter table %I enable row level security', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke all on table public.%I from anon', t); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('revoke all on table public.%I from authenticated', t); end if;
  end loop;
end $$;
`;

let ready: Promise<void> | null = null;
export function ensureAccountTables() {
  ready ??= sql().unsafe(ACCOUNTS_DDL).then(() => undefined).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
