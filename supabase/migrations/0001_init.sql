-- LoveZone — основна схема (v2). Всички суми са в евроценти (integer minor units).
-- Прилага се с: npm run db:migrate   (или SQL Editor в Supabase → поставете файла → Run)

create extension if not exists pgcrypto;

create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now());

-- ───────────────────────── Каталог ─────────────────────────
create table if not exists products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  full_name        text not null,
  headline         text not null default '',
  subhead          text not null default '',
  description      text not null default '',
  min_age          int,
  images           jsonb not null default '[]'::jsonb,  -- [{src, alt}]
  video            jsonb,                                 -- {src, poster} | null
  gtin             text,
  active           boolean not null default true,
  content_confirmed boolean not null default false,       -- търговецът е потвърдил текстовете
  seo_title        text,
  seo_description  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists product_offers (
  id                 uuid primary key default gen_random_uuid(),
  product_id         uuid not null references products(id) on delete cascade,
  code               text not null unique,               -- стабилен идентификатор (single, duo, gift…)
  title              text not null,
  short              text not null default '',
  description        text not null default '',
  units              int not null default 1 check (units > 0),  -- брой игри в пакета (за наличност)
  price_minor        int not null check (price_minor >= 0),
  compare_at_minor   int check (compare_at_minor is null or compare_at_minor > price_minor),
  currency           text not null default 'EUR' check (currency = 'EUR'),
  sku                text not null unique,
  badge              text,
  active             boolean not null default true,
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- Наличността се води в игри (units), общо за продукта; пакетите я консумират.
create table if not exists inventory (
  product_id          uuid primary key references products(id) on delete cascade,
  stock               int not null default 0,
  low_stock_threshold int not null default 10,
  track_stock         boolean not null default true,
  updated_at          timestamptz not null default now()
);

create table if not exists stock_movements (
  id          bigint generated always as identity primary key,
  product_id  uuid not null references products(id) on delete cascade,
  delta       int not null,
  reason      text not null,            -- order | cancel | manual | return | initial
  order_id    uuid,
  actor_id    uuid,
  note        text,
  stock_after int not null,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── Клиенти и поръчки ─────────────────────────
create table if not exists customers (
  id          uuid primary key default gen_random_uuid(),
  phone       text not null unique,       -- нормализиран 359XXXXXXXXX
  first_name  text not null,
  last_name   text not null,
  email       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create sequence if not exists order_number_seq start 100101;

create table if not exists orders (
  id                 uuid primary key default gen_random_uuid(),
  number             text not null unique,
  public_token_hash  text not null unique,     -- sha256 на случаен токен; токенът е само в линка
  idempotency_key    text not null unique,
  customer_id        uuid references customers(id),
  customer           jsonb not null,           -- snapshot: имена, телефон, имейл
  shipping           jsonb not null,           -- snapshot: куриер, тип, офис/адрес
  order_status       text not null default 'new'
                     check (order_status in ('new','confirmed','processing','shipped','delivered','cancelled','returned','refunded')),
  payment_method     text not null check (payment_method in ('cod','card')),
  payment_status     text not null
                     check (payment_status in ('pending','paid','failed','cash_on_delivery','collected','partially_refunded','refunded')),
  subtotal_minor     int not null,
  discount_minor     int not null default 0,
  shipping_minor     int not null default 0,
  cod_fee_minor      int not null default 0,
  total_minor        int not null,
  currency           text not null default 'EUR',
  discount_code      text,
  discreet           boolean not null default true,
  notes              text,
  marketing_consent  boolean not null default false,
  terms_version      text not null,
  next_order_code    text,
  source             jsonb,                    -- utm_*, referrer, landing (само при съгласие)
  client_meta        jsonb,                    -- ip/ua/fbp/fbc за CAPI (само при рекламно съгласие)
  purchase_tracked_at timestamptz,             -- ledger: purchase събитието е изпратено от браузъра
  capi_sent_at       timestamptz,              -- ledger: сървърното Purchase е изпратено
  cancel_reason      text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists orders_created_idx on orders (created_at desc);
create index if not exists orders_status_idx on orders (order_status);
create index if not exists orders_phone_idx on orders ((customer->>'phone'));

create table if not exists order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references orders(id) on delete cascade,
  offer_id          uuid references product_offers(id),
  offer_code        text not null,
  sku               text not null,
  title             text not null,
  units             int not null,
  quantity          int not null check (quantity > 0),
  unit_price_minor  int not null,
  line_total_minor  int not null,
  vat_rate          numeric(5,2) not null default 20
);

create table if not exists order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id) on delete cascade,
  type        text not null,          -- status | payment | shipment | note | email | system
  message     text not null,
  data        jsonb,
  actor_id    uuid,
  created_at  timestamptz not null default now()
);
create index if not exists order_events_order_idx on order_events (order_id, created_at);

-- ───────────────────────── Плащания ─────────────────────────
create table if not exists payments (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references orders(id) on delete cascade,
  provider            text not null,          -- stripe | cod
  provider_reference  text,                   -- checkout session / payment intent
  amount_minor        int not null,
  currency            text not null default 'EUR',
  status              text not null check (status in ('pending','paid','failed','cash_on_delivery','collected','partially_refunded','refunded')),
  refunded_minor      int not null default 0,
  checkout_url        text,
  paid_at             timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (provider, provider_reference)
);

create table if not exists refunds (
  id                  uuid primary key default gen_random_uuid(),
  payment_id          uuid not null references payments(id) on delete cascade,
  amount_minor        int not null check (amount_minor > 0),
  provider_reference  text,
  method              text not null check (method in ('api','manual')),
  status              text not null check (status in ('pending','succeeded','failed')),
  reason              text,
  actor_id            uuid,
  created_at          timestamptz not null default now()
);

-- ───────────────────────── Доставка ─────────────────────────
create table if not exists shipments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders(id) on delete cascade,
  carrier         text not null check (carrier in ('econt','speedy')),
  delivery_type   text not null check (delivery_type in ('office','address')),
  office_code     text,
  office_name     text,
  city            text not null,
  postcode        text,
  address         text,
  waybill         text,
  tracking_url    text,
  label_url       text,
  cost_minor      int,
  cod_minor       int not null default 0,
  status          text not null default 'pending'
                  check (status in ('pending','created','in_transit','delivered','returned','cancelled','error')),
  manual          boolean not null default false,
  last_error      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists shipments_order_idx on shipments (order_id);

-- Кеш на офиси/автомати от API на куриерите (синхронизира се от админ панела)
create table if not exists courier_offices (
  carrier    text not null,
  code       text not null,
  name       text not null,
  city       text not null,
  postcode   text,
  address    text,
  kind       text not null default 'office',   -- office | apm (автомат)
  search     text not null,
  updated_at timestamptz not null default now(),
  primary key (carrier, code)
);
create index if not exists courier_offices_search_idx on courier_offices (carrier, search text_pattern_ops);

-- ───────────────────────── Отстъпки ─────────────────────────
create table if not exists discount_codes (
  id                   uuid primary key default gen_random_uuid(),
  code                 text not null unique,
  kind                 text not null check (kind in ('percent','fixed')),
  value                int not null check (value > 0),   -- процент (1–100) или евроценти
  starts_at            timestamptz,
  ends_at              timestamptz,
  usage_limit          int,                             -- общ лимит (null = без лимит)
  used_count           int not null default 0,
  per_customer_limit   int,                             -- лимит на телефон
  min_order_minor      int not null default 0,
  allowed_offer_codes  text[],                          -- null = всички пакети
  active               boolean not null default true,
  note                 text,
  source_order_id      uuid,
  created_at           timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);

create table if not exists discount_redemptions (
  id           bigint generated always as identity primary key,
  code_id      uuid not null references discount_codes(id) on delete cascade,
  order_id     uuid not null unique references orders(id) on delete cascade,
  customer_phone text not null,
  created_at   timestamptz not null default now()
);

-- ───────────────────────── Съдържание ─────────────────────────
create table if not exists reviews (
  id                uuid primary key default gen_random_uuid(),
  author            text not null,
  city              text,
  rating            int not null check (rating between 1 and 5),
  title             text not null,
  body              text not null,
  review_date       date not null default current_date,
  source            text not null default 'email',   -- email | site | google | instagram…
  verified_purchase boolean not null default false,
  order_id          uuid references orders(id) on delete set null,
  permission        boolean not null default false,  -- клиентът е разрешил публикуване
  status            text not null default 'pending' check (status in ('pending','approved','hidden')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table if not exists content_blocks (
  key         text primary key,     -- hero, benefits, how_it_works, specs, faq, delivery, discreet…
  value       jsonb not null,
  updated_by  uuid,
  updated_at  timestamptz not null default now()
);

create table if not exists site_settings (
  key         text primary key,     -- store, company, contact, shipping, payments, legal
  value       jsonb not null,
  updated_by  uuid,
  updated_at  timestamptz not null default now()
);

create table if not exists page_seo (
  path         text primary key,
  title        text,
  description  text,
  og_image     text,
  noindex      boolean not null default false,
  updated_at   timestamptz not null default now()
);

create table if not exists contact_messages (
  id           bigint generated always as identity primary key,
  type         text not null check (type in ('contact','return')),
  name         text not null,
  email        text not null,
  phone        text,
  order_number text,
  reason       text,
  message      text not null,
  handled      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ───────────────────────── Администрация и одит ─────────────────────────
create table if not exists admin_users (
  id              uuid primary key default gen_random_uuid(),
  email           text not null unique,
  name            text not null,
  role            text not null check (role in ('owner','admin','operator','fulfillment')),
  password_hash   text not null,
  totp_secret     text,
  totp_enabled    boolean not null default false,
  active          boolean not null default true,
  failed_attempts int not null default 0,
  locked_until    timestamptz,
  last_login_at   timestamptz,
  created_at      timestamptz not null default now()
);

create table if not exists admin_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references admin_users(id) on delete cascade,
  token_hash    text not null unique,
  mfa_passed    boolean not null default false,
  ip            text,
  user_agent    text,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  expires_at    timestamptz not null
);

create table if not exists audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  actor_email text,
  action      text not null,
  entity      text not null,
  entity_id   text,
  before      jsonb,
  after       jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists audit_created_idx on audit_logs (created_at desc);

create table if not exists webhook_events (
  id            bigint generated always as identity primary key,
  provider      text not null,
  event_id      text not null,
  type          text not null,
  status        text not null default 'received' check (status in ('received','processed','ignored','failed')),
  error         text,
  attempts      int not null default 1,
  received_at   timestamptz not null default now(),
  processed_at  timestamptz,
  unique (provider, event_id)
);

create table if not exists integration_errors (
  id          bigint generated always as identity primary key,
  integration text not null,      -- econt | speedy | stripe | resend | meta
  operation   text not null,
  order_id    uuid,
  message     text not null,
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists email_log (
  id            bigint generated always as identity primary key,
  order_id      uuid references orders(id) on delete set null,
  template      text not null,
  to_masked     text not null,       -- без пълен имейл в логовете
  status        text not null check (status in ('queued','sent','failed','skipped')),
  attempts      int not null default 0,
  last_error    text,
  provider_id   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists consent_records (
  id            bigint generated always as identity primary key,
  consent_id    uuid not null,
  version       text not null,
  necessary     boolean not null default true,
  analytics     boolean not null,
  marketing     boolean not null,
  created_at    timestamptz not null default now()
);

create table if not exists rate_limits (
  key       text primary key,
  count     int not null,
  reset_at  timestamptz not null
);

-- ───────────────────────── Тригери ─────────────────────────
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['products','product_offers','customers','orders','payments','shipments','reviews','email_log'] loop
    execute format('drop trigger if exists %I_touch on %I', t, t);
    execute format('create trigger %I_touch before update on %I for each row execute function touch_updated_at()', t, t);
  end loop;
end $$;

-- ───────────────────────── Сигурност ─────────────────────────
-- Сайтът достъпва базата САМО от сървъра (DATABASE_URL). Публичните роли на Supabase (anon, authenticated)
-- нямат никакви права: RLS е включен без политики И правата са отнети (RLS сам по себе си не отменя grants).
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon';
    execute 'revoke all on all sequences in schema public from anon';
    execute 'alter default privileges in schema public revoke all on tables from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on all tables in schema public from authenticated';
    execute 'revoke all on all sequences in schema public from authenticated';
    execute 'alter default privileges in schema public revoke all on tables from authenticated';
  end if;
end $$;

