-- Качени снимки (пазят се в базата и се сервират от /media/<id>.<ext>)
create table if not exists media (
  id           text primary key,
  content_type text not null,
  size         integer not null,
  width        integer,
  height       integer,
  data         bytea not null,
  source_url   text,
  created_by   text,
  created_at   timestamptz not null default now()
);

-- Същата защита като в 0001: RLS без политики + отнети права за публичните роли на Supabase
alter table media enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.media from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.media from authenticated';
  end if;
end $$;
