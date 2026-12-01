-- Блог: статии за SEO. Тялото е „облекчен markdown“ (виж src/lib/blog/markdown.tsx), рендира се без суров HTML.
create table if not exists blog_posts (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null,
  excerpt          text not null default '',
  body             text not null default '',
  cover_url        text,
  cover_alt        text,
  seo_title        text,
  seo_description  text,
  author           text not null default 'Екипът на LoveZone',
  status           text not null default 'draft' check (status in ('draft', 'published')),
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists blog_posts_published_idx on blog_posts (status, published_at desc);

drop trigger if exists blog_posts_touch on blog_posts;
create trigger blog_posts_touch before update on blog_posts for each row execute function touch_updated_at();

-- Същата защита като в 0001: RLS без политики + отнети права за публичните роли на Supabase
alter table blog_posts enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.blog_posts from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.blog_posts from authenticated';
  end if;
end $$;
