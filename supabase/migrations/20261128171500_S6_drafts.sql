-- S6 · Home sentence drafts
--
-- The home page sentence ("Once upon a time, <name>, age <n>, who loved ...")
-- is saved as the parent types, in the browser and here, so S7/S8 can pick
-- the guest's draft up after sign-in. No login is needed to save one.
--
-- The draft id is a random uuid held only by the parent's browser; it works
-- like a bearer secret. Reads and writes go through /api/drafts using the
-- service role, so there are no policies for anon or authenticated.
-- Drafts hold a child's first name and age, so they are deleted after 30 days
-- by the daily cleanup job.

create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists drafts_updated_at_idx on public.drafts (updated_at);
create index if not exists drafts_user_id_idx on public.drafts (user_id);

alter table public.drafts enable row level security;
revoke all on public.drafts from anon, authenticated;
