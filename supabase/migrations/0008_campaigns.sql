-- Кампании (ръчни, насрочени и седмичен бюлетин) към активните абонати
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
