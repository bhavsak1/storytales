-- S12 · International: currency and regions (Razorpay only; no Stripe yet)
--
-- orders.region:    the visitor's region when the preview was made
--                   ('in' | 'us' | 'uk' | 'eu'); picks spelling and setting.
-- orders.currency:  what the order is charged in. Fixed when the draft is
--                   made, so the preview, the quote and Razorpay all agree.
-- orders.art_style: the house illustration style (region default, or the
--                   parent's choice).
-- photo_consents.law: the privacy law the consent wording was shown under
--                   (DPDP, COPPA, UK GDPR or GDPR).
-- prices: one storybook_digital row per new currency. They start as
--   coming_soon = true with amount 0: until the owner sets a real amount and
--   turns coming_soon off, that region is shown and charged in ₹.

alter table public.orders
  add column if not exists region text not null default 'in',
  add column if not exists currency text not null default 'INR',
  add column if not exists art_style text;

alter table public.orders drop constraint if exists orders_region_check;
alter table public.orders add constraint orders_region_check check (region in ('in', 'us', 'uk', 'eu'));
alter table public.orders drop constraint if exists orders_currency_check;
alter table public.orders add constraint orders_currency_check check (currency in ('INR', 'USD', 'GBP', 'EUR'));
alter table public.orders drop constraint if exists orders_art_style_check;
alter table public.orders add constraint orders_art_style_check
  check (art_style is null or art_style in ('soft-watercolour', 'folk-bright', 'modern-bold', 'nordic-calm'));

alter table public.photo_consents add column if not exists law text;

insert into public.prices (product, flavour, currency, amount_minor, coming_soon) values
  ('storybook_digital', 'standard', 'USD', 0, true),
  ('storybook_digital', 'standard', 'GBP', 0, true),
  ('storybook_digital', 'standard', 'EUR', 0, true)
on conflict (product, flavour, currency) do nothing;
