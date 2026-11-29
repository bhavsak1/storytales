-- S8 · Checkout, reader and My books
--
-- Referrals (OI-04 lean: the same ₹ discount for both sides):
--   referral_codes: one code per signed-in parent.
--   referral_credits: a discount waiting to be used. The friend who uses a
--     code gets it on their first book at checkout; the code's owner gets a
--     credit for their next book once the friend has paid.
-- The amount lives in prices (product 'referral_discount') so the owner can
-- change it without a deploy.
-- orders: what was applied at checkout, and the gift flag.

create table if not exists public.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.referral_credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_minor integer not null check (amount_minor > 0),
  source_order_id uuid references public.orders(id) on delete set null,
  used_order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index if not exists referral_credits_user_idx on public.referral_credits (user_id) where used_order_id is null;
-- One referrer credit per paid order that used a code.
create unique index if not exists referral_credits_source_idx on public.referral_credits (source_order_id);

alter table public.referral_codes enable row level security;
alter table public.referral_credits enable row level security;
revoke all on public.referral_codes from anon, authenticated;
revoke all on public.referral_credits from anon, authenticated;

alter table public.orders
  add column if not exists referral_code text,
  add column if not exists discount_minor integer not null default 0,
  add column if not exists credit_id uuid references public.referral_credits(id) on delete set null,
  add column if not exists gift boolean not null default false;

insert into public.prices (product, flavour, currency, amount_minor)
values ('referral_discount', 'standard', 'INR', 1000)
on conflict (product, flavour, currency) do nothing;
