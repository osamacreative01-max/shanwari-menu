-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.

-- Menu, categories, settings and promo codes (one row each, stored as JSON).
create table if not exists public.site_data (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Orders. Numbers start at 1001.
create sequence if not exists public.order_number_seq start 1001;
create table if not exists public.orders (
  id text primary key,
  number integer not null default nextval('public.order_number_seq'),
  status text not null default 'new',
  created_at timestamptz not null default now(),
  data jsonb not null
);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- Only the server (service role key) reads and writes these tables.
alter table public.site_data enable row level security;
alter table public.orders enable row level security;

-- Public bucket for dish photos.
insert into storage.buckets (id, name, public)
values ('dishes', 'dishes', true)
on conflict (id) do nothing;
