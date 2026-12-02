-- Ключове на интеграции, въведени от админ панела (стойностите са криптирани с AES-256-GCM)
create table if not exists integration_keys (
  name        text primary key,
  value_enc   text not null,
  updated_by  uuid,
  updated_at  timestamptz not null default now()
);

do $$
begin
  alter table integration_keys enable row level security;
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on table public.integration_keys from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on table public.integration_keys from authenticated; end if;
end $$;
