-- Каталог: категории (с подкатегории) и връзка продукт → категория
create table if not exists categories (
  id               uuid primary key default gen_random_uuid(),
  parent_id        uuid references categories(id) on delete set null,
  slug             text not null unique,
  name             text not null,
  description      text not null default '',
  image            text not null default '',
  seo_title        text,
  seo_description  text,
  sort_order       int not null default 0,
  active           boolean not null default true,
  created_at       timestamptz not null default now()
);
create index if not exists categories_parent_idx on categories (parent_id);

alter table products add column if not exists category_id uuid references categories(id) on delete set null;
alter table products add column if not exists sort_order int not null default 0;
alter table products add column if not exists short_text text not null default '';
alter table products add column if not exists adult_content boolean not null default false;  -- за Google Merchant: само ако продуктът е сексуално внушаващ
create index if not exists products_category_idx on products (category_id) where active;

do $$
begin
  alter table categories enable row level security;
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on table public.categories from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on table public.categories from authenticated; end if;
end $$;
