-- S13 · Showcase, analytics and launch
--
-- showcase_books: real books the owner puts on the home-page shelf. A row
--   makes that one book readable by anyone at /read/<order_id> (no PDF, no
--   grandparent voices). Only added from /admin, only with the parent's
--   permission recorded (CLAUDE.md §7: no invented social proof; §6: exposing
--   children's data is owner-reviewed). Server-only, like orders.
-- error_events: server and browser errors for the owner's /admin page and
--   alert emails. Messages are scrubbed of emails, ids and URLs before they
--   are saved. Server-only. Old rows are deleted after 30 days.

create table if not exists public.showcase_books (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  tone text not null default 'ink' check (tone in ('ink', 'vermilion', 'green', 'turmeric', 'plum')),
  lang text,
  sort integer not null default 0,
  parent_permission_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.showcase_books enable row level security;
revoke all on public.showcase_books from anon, authenticated;

create table if not exists public.error_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null check (source in ('server', 'browser')),
  route text not null,
  message text not null,
  digest text,
  alerted boolean not null default false
);

create index if not exists error_events_created_idx on public.error_events (created_at desc);
alter table public.error_events enable row level security;
revoke all on public.error_events from anon, authenticated;
