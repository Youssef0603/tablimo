-- Tablimo core schema.
-- Every tenant-owned row carries restaurant_id. Child rows reference parents through
-- composite foreign keys (id, restaurant_id) so a row can never point into another tenant.

create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'manager', 'editor');
create type public.restaurant_status as enum ('draft', 'active', 'suspended');
create type public.subscription_status as enum ('pending', 'active', 'expired', 'cancelled');
create type public.payment_method as enum ('wave', 'orange_money', 'mtn_momo', 'moov_money', 'cash', 'bank', 'other');
create type public.counter_metric as enum ('menu_view', 'dish_view', 'whatsapp_tap', 'share', 'call_tap', 'maps_tap');

-- ---------------------------------------------------------------------------
-- Users / platform
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Super-admins. Writable only with the service role (no RLS write policy).
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Plans: names, prices, limits and feature flags are data, not code.
create table public.plans (
  id text primary key check (id ~ '^[a-z0-9_-]{2,32}$'),
  name text not null,
  price_fcfa_monthly integer not null default 0 check (price_fcfa_monthly >= 0),
  -- e.g. {"max_dishes": 60, "max_photos": 20, "stats_history_days": 7, "max_branches": 1}
  limits jsonb not null default '{}'::jsonb,
  -- e.g. {"remove_branding": false, "translations": true, "table_qr": false}
  features jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index plans_one_default on public.plans (is_default) where is_default;

-- ---------------------------------------------------------------------------
-- Restaurants
-- ---------------------------------------------------------------------------
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique
    check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$')
    check (slug::text not in (
      'admin','api','app','dashboard','design','login','logout','signup','inscription','connexion',
      'auth','static','_next','public','assets','img','images','offline','settings','help','aide',
      'tarifs','pricing','about','legal','privacy','terms','www','mail','support','status')),
  name text not null check (length(name) between 1 and 80),
  tagline_fr text,
  tagline_en text,
  cuisine text,
  logo_path text,
  cover_path text,
  accent_color text not null default '#E4572E' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+225\d{10}$'),
  phone text check (phone is null or phone ~ '^\+225\d{10}$'),
  address text,
  city text not null default 'Abidjan',
  maps_url text,
  latitude double precision,
  longitude double precision,
  timezone text not null default 'Africa/Abidjan',
  default_locale text not null default 'fr' check (default_locale in ('fr', 'en')),
  plan_id text not null default 'free' references public.plans (id),
  status public.restaurant_status not null default 'draft',
  published boolean not null default false,
  menu_updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  slug extensions.citext not null check (slug ~ '^[a-z0-9-]{1,48}$'),
  address text,
  phone text check (phone is null or phone ~ '^\+225\d{10}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+225\d{10}$'),
  is_main boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (restaurant_id, slug),
  unique (id, restaurant_id)
);
create unique index branches_one_main on public.branches (restaurant_id) where is_main;

create table public.memberships (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);
create index memberships_user on public.memberships (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  email extensions.citext,
  phone text,
  role public.member_role not null check (role <> 'owner'),
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users (id) on delete set null,
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);

-- ---------------------------------------------------------------------------
-- Menu
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name_fr text not null check (length(name_fr) between 1 and 60),
  name_en text,
  description_fr text,
  description_en text,
  position integer not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, restaurant_id)
);
create index categories_restaurant on public.categories (restaurant_id, position);

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid not null,
  name_fr text not null check (length(name_fr) between 1 and 80),
  name_en text,
  description_fr text check (length(description_fr) <= 400),
  description_en text check (length(description_en) <= 400),
  -- Null when the price comes only from variants.
  price_fcfa integer check (price_fcfa is null or price_fcfa between 0 and 10000000),
  image_path text,
  tags text[] not null default '{}',
  available boolean not null default true,
  visible boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, restaurant_id),
  foreign key (category_id, restaurant_id) references public.categories (id, restaurant_id) on delete cascade
);
create index dishes_category on public.dishes (restaurant_id, category_id, position);

create table public.dish_variants (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  dish_id uuid not null,
  name_fr text not null check (length(name_fr) between 1 and 40),
  name_en text,
  price_fcfa integer not null check (price_fcfa between 0 and 10000000),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (dish_id, restaurant_id) references public.dishes (id, restaurant_id) on delete cascade
);
create index dish_variants_dish on public.dish_variants (dish_id, position);

-- Per-branch overrides of price / availability (UI comes later; model now).
create table public.branch_dish_overrides (
  branch_id uuid not null,
  dish_id uuid not null,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  price_fcfa integer check (price_fcfa is null or price_fcfa between 0 and 10000000),
  available boolean,
  hidden boolean not null default false,
  primary key (branch_id, dish_id),
  foreign key (branch_id, restaurant_id) references public.branches (id, restaurant_id) on delete cascade,
  foreign key (dish_id, restaurant_id) references public.dishes (id, restaurant_id) on delete cascade
);

-- Menu of the day / specials. One row per item per day.
create table public.daily_specials (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  valid_on date not null,
  dish_id uuid,
  title_fr text not null check (length(title_fr) between 1 and 80),
  title_en text,
  description_fr text,
  description_en text,
  price_fcfa integer check (price_fcfa is null or price_fcfa between 0 and 10000000),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (dish_id, restaurant_id) references public.dishes (id, restaurant_id) on delete cascade
);
create index daily_specials_day on public.daily_specials (restaurant_id, valid_on);

-- Opening hours. closes_at < opens_at means the slot runs past midnight.
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  branch_id uuid,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Monday
  opens_at time not null,
  closes_at time not null,
  foreign key (branch_id, restaurant_id) references public.branches (id, restaurant_id) on delete cascade
);
create index opening_hours_restaurant on public.opening_hours (restaurant_id, weekday);

-- Table / zone QR variants (analytics only).
create table public.table_codes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  branch_id uuid,
  label text not null check (label ~ '^[A-Za-z0-9_-]{1,24}$'),
  zone text,
  created_at timestamptz not null default now(),
  unique (restaurant_id, label),
  foreign key (branch_id, restaurant_id) references public.branches (id, restaurant_id) on delete cascade
);

-- Uploaded paper menus to transcribe (manually now, AI later).
create table public.menu_imports (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  file_path text not null,
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'done', 'failed')),
  notes text,
  extracted jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Billing (manual now, mobile-money provider later)
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  plan_id text not null references public.plans (id),
  status public.subscription_status not null default 'pending',
  starts_at date not null default current_date,
  paid_until date,
  amount_fcfa integer check (amount_fcfa is null or amount_fcfa >= 0),
  payment_method public.payment_method,
  payment_reference text,
  -- Automated billing later (e.g. 'wave', 'cinetpay'); null = recorded manually by an admin.
  provider text,
  provider_ref text,
  recorded_by uuid references auth.users (id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create index subscriptions_restaurant on public.subscriptions (restaurant_id, paid_until desc);

-- ---------------------------------------------------------------------------
-- Analytics: aggregated daily counters (never one row per view)
-- ---------------------------------------------------------------------------
create table public.daily_counters (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  day date not null,
  metric public.counter_metric not null,
  dish_id uuid not null default '00000000-0000-0000-0000-000000000000',
  table_label text not null default '',
  count integer not null default 0,
  primary key (restaurant_id, day, metric, dish_id, table_label)
);

-- ---------------------------------------------------------------------------
-- Audit log (admin actions, impersonation, ownership transfers)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  restaurant_id uuid references public.restaurants (id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_restaurant on public.audit_log (restaurant_id, created_at desc);
