-- S3 · Payment-safe book generation
--
-- Order status machine: draft → previewed → paid → generating → ready | failed
-- with a timestamp per step, the saved preview (reused for pages 1–2) and a
-- log of Razorpay webhook events so a repeated webhook is ignored.

alter table public.orders
  add column if not exists preview jsonb,
  add column if not exists previewed_at timestamptz,
  add column if not exists paid_at timestamptz,
  add column if not exists generating_at timestamptz,
  add column if not exists ready_at timestamptz,
  add column if not exists failed_at timestamptz,
  add column if not exists email_sent_at timestamptz,
  add column if not exists attempts integer not null default 0;

-- Map old statuses onto the new machine.
update public.orders set status = 'ready' where status = 'complete';
update public.orders set status = 'failed', failed_at = now() where status = 'generating';
update public.orders
  set status = case when payment_status = 'paid' then 'paid' else 'draft' end
  where status is null or status = 'pending';

alter table public.orders alter column status set default 'draft';
alter table public.orders alter column status set not null;
alter table public.orders
  add constraint orders_status_check
  check (status in ('draft', 'previewed', 'paid', 'generating', 'ready', 'failed'));

create index if not exists orders_status_idx on public.orders (status);

-- Razorpay webhook events already handled (idempotency). Server only.
create table if not exists public.payment_events (
  id text primary key,          -- x-razorpay-event-id
  event text not null,
  razorpay_order_id text,
  received_at timestamptz not null default now()
);
alter table public.payment_events enable row level security;
revoke all on public.payment_events from anon, authenticated;
