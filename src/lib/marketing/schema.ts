import "server-only";
import { sql } from "@/lib/db/client";

// Същият SQL като supabase/migrations/0005_marketing.sql и 0006_automation.sql (проверява се с тест)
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

export const AUTOMATION_DDL = `-- Автоматични имейли: изоставени колички, отказали се от напомняния, заявки за отзиви
create table if not exists abandoned_carts (
  id            uuid primary key default gen_random_uuid(),
  email         text not null,
  lines         jsonb not null,                 -- [{ "code": "...", "qty": 1 }]
  total_minor   int not null default 0,
  status        text not null default 'open' check (status in ('open','recovered','stopped')),
  recover_token text not null unique,
  discount_code text,
  consent_text  text not null,
  consent_at    timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists abandoned_carts_open_email on abandoned_carts (email) where status = 'open';

create table if not exists email_optouts (
  email       text primary key,
  created_at  timestamptz not null default now()
);

alter table email_queue add column if not exists cart_id uuid references abandoned_carts(id) on delete cascade;
alter table email_queue add column if not exists order_id uuid references orders(id) on delete cascade;
create index if not exists email_queue_cart_idx on email_queue (cart_id) where cart_id is not null;
create index if not exists email_queue_order_idx on email_queue (order_id) where order_id is not null;

-- Един отзив на поръчка
create unique index if not exists reviews_order_unique on reviews (order_id) where order_id is not null;

do $$
declare t text;
begin
  foreach t in array array['abandoned_carts','email_optouts'] loop
    execute format('alter table %I enable row level security', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke all on table public.%I from anon', t); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('revoke all on table public.%I from authenticated', t); end if;
  end loop;
  drop trigger if exists abandoned_carts_touch on abandoned_carts;
  create trigger abandoned_carts_touch before update on abandoned_carts for each row execute function touch_updated_at();
end $$;
`;

// Същият SQL като supabase/migrations/0008_campaigns.sql (проверява се с тест)
export const CAMPAIGNS_DDL = `-- Кампании (ръчни, насрочени и седмичен бюлетин) към активните абонати
create table if not exists campaigns (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null default 'manual' check (kind in ('manual','weekly')),
  week_key    text unique,                       -- само за седмичния: напр. 2026-W49 (защита от дублиране)
  name        text not null,
  subject     text not null,
  title       text not null,
  body        text not null,                     -- обикновен текст; абзаците се разделят с празен ред
  cta_label   text not null default '',
  cta_url     text not null default '',
  status      text not null default 'draft' check (status in ('draft','scheduled','sending','sent','cancelled')),
  send_at     timestamptz,
  queued_at   timestamptz,
  queued_count int not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists campaigns_due_idx on campaigns (send_at) where status = 'scheduled';

alter table email_queue add column if not exists campaign_id uuid references campaigns(id) on delete set null;
create index if not exists email_queue_campaign_idx on email_queue (campaign_id) where campaign_id is not null;

do $$
begin
  alter table campaigns enable row level security;
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on table public.campaigns from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on table public.campaigns from authenticated; end if;
end $$;
`;

let ready: Promise<void> | null = null;
// Таблиците се създават при първо ползване, ако миграциите още не са пускани
export function ensureMarketingTables() {
  ready ??= (async () => {
    const db = sql();
    await db.unsafe(MARKETING_DDL);
    await db.unsafe(AUTOMATION_DDL);
    await db.unsafe(CAMPAIGNS_DDL);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
