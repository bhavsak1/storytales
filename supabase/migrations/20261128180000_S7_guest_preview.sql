-- S7 · Guest preview flow
--
-- photo_consents: a parent or guardian agrees to the use of the child's photo
--   before any upload (CLAUDE.md rule 5). One row per agreement, with the time
--   and the policy text version. Server-only (service role), like orders.
-- orders.preview_progress: real progress of a preview being painted, read by
--   the painting screen: {"stage": "writing" | "painting" | "ready" | "failed",
--   "done": <pages painted>, "total": <pages to paint>}.

create table if not exists public.photo_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consented_at timestamptz not null default now(),
  policy_version text not null
);

create index if not exists photo_consents_user_idx on public.photo_consents (user_id, consented_at desc);

alter table public.photo_consents enable row level security;
revoke all on public.photo_consents from anon, authenticated;

alter table public.orders add column if not exists preview_progress jsonb;
