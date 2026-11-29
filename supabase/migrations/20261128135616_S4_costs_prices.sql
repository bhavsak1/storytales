-- S4 · Cost tracking and pricing config
--
-- prices: what the site charges, per product, flavour and currency. Read by
--   the site at request time, so a change here needs no deploy.
-- order_costs: one row per paid API call (Claude or image), with an estimated
--   cost, so every order shows what it cost to make.

create table if not exists public.prices (
  id uuid primary key default gen_random_uuid(),
  product text not null,                 -- e.g. storybook_digital, colorbook_digital
  flavour text not null default 'standard',
  currency text not null default 'INR',
  amount_minor integer not null check (amount_minor >= 0),   -- paise / cents
  compare_at_minor integer check (compare_at_minor is null or compare_at_minor >= 0),
  active boolean not null default true,
  coming_soon boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (product, flavour, currency)
);

alter table public.prices enable row level security;
-- Prices are public information: anyone may read active rows. Only the
-- service role (or the dashboard SQL editor) changes them.
create policy "Anyone reads active prices" on public.prices
  for select to anon, authenticated
  using (active);
revoke insert, update, delete on public.prices from anon, authenticated;

-- Today's live prices, copied from lib/pricing.ts (unchanged for now; OI-01
-- decides launch prices after this cost data exists).
insert into public.prices (product, amount_minor, compare_at_minor, coming_soon) values
  ('storybook_digital',  5000, 29900, false),
  ('storybook_print',  119900, null,  true),
  ('storybook_both',   139900, null,  true),
  ('colorbook_digital',  5000, 29900, false)
on conflict (product, flavour, currency) do nothing;

create table if not exists public.order_costs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id uuid references public.orders (id) on delete cascade,  -- null for photo checks
  stage text not null check (stage in ('photo', 'preview', 'book')),
  provider text not null check (provider in ('claude', 'image')),
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  images integer not null default 0,
  cost_usd numeric(10, 5) not null default 0
);
create index if not exists order_costs_order_id_idx on public.order_costs (order_id);

alter table public.order_costs enable row level security;
-- No policies: server only (admin page uses the service role).
revoke all on public.order_costs from anon, authenticated;

-- Per-order totals for the admin page.
create or replace view public.order_cost_totals
with (security_invoker = true) as
select
  order_id,
  sum(cost_usd)       as cost_usd,
  sum(input_tokens)   as input_tokens,
  sum(output_tokens)  as output_tokens,
  sum(images)         as images,
  string_agg(distinct model, ', ') as models
from public.order_costs
where order_id is not null
group by order_id;
revoke all on public.order_cost_totals from anon, authenticated;
