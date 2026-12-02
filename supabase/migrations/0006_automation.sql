-- Автоматични имейли: изоставени колички, отказали се от напомняния, заявки за отзиви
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
