-- S2 · Lock down data, storage and APIs
--
-- Safe to run on production as one transaction. It does not delete any rows or
-- files. Every app write now goes through the server with the service role, so
-- the browser (anon / authenticated) only gets owner-only SELECT access.

-- ─────────────────────────────────────────────────────────────
-- 1. Relationships, NOT NULL and indexes
-- ─────────────────────────────────────────────────────────────

-- These columns used to default to a random uuid, which hid broken links.
alter table public.stories       alter column order_id drop default;
alter table public.illustrations alter column story_id drop default;
alter table public.illustrations alter column order_id drop default;

alter table public.stories       alter column order_id set not null;
alter table public.illustrations alter column story_id set not null;
alter table public.illustrations alter column order_id set not null;

alter table public.stories
  add constraint stories_order_id_fkey
  foreign key (order_id) references public.orders (id) on delete cascade;
alter table public.illustrations
  add constraint illustrations_story_id_fkey
  foreign key (story_id) references public.stories (id) on delete cascade;
alter table public.illustrations
  add constraint illustrations_order_id_fkey
  foreign key (order_id) references public.orders (id) on delete cascade;

-- Production has old orders whose user no longer exists in auth.users, so the
-- key is added NOT VALID: every new or changed row is checked, old rows are
-- left alone. Payment records are kept if a user is deleted (set null).
alter table public.orders
  add constraint orders_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete set null not valid;

create index if not exists orders_user_id_idx            on public.orders (user_id);
create index if not exists orders_razorpay_order_id_idx  on public.orders (razorpay_order_id);
create index if not exists stories_order_id_idx          on public.stories (order_id);
create index if not exists illustrations_story_id_idx    on public.illustrations (story_id);
create index if not exists illustrations_order_id_idx    on public.illustrations (order_id);

-- Everything the server needs to build a paid book (gender, length,
-- dedication, delivery email, photo path) is saved on the order when it is
-- created, so generation never trusts values sent again by the browser.
alter table public.orders add column if not exists details jsonb not null default '{}'::jsonb;

-- PDFs: store the private storage path; pdf_url becomes the app route that
-- checks the owner and redirects to a short signed URL.
alter table public.stories add column if not exists pdf_path text;

update public.stories
set pdf_path = replace(substring(pdf_url from '/storybooks/(.*)$'), '%20', ' ')
where pdf_url like '%/storage/v1/object/public/storybooks/%' and pdf_path is null;

update public.stories
set pdf_url = '/api/books/' || id || '/pdf'
where pdf_path is not null;

-- ─────────────────────────────────────────────────────────────
-- 2. Row level security: owner-only reads, no client writes
-- ─────────────────────────────────────────────────────────────

alter table public.orders        enable row level security;
alter table public.stories       enable row level security;
alter table public.illustrations enable row level security;
alter table public.profiles      enable row level security;

create policy "Owners read their orders" on public.orders
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Owners read their stories" on public.stories
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = stories.order_id and o.user_id = (select auth.uid())
  ));

create policy "Owners read their illustrations" on public.illustrations
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = illustrations.order_id and o.user_id = (select auth.uid())
  ));

create policy "Users read their profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users update their profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Belt and braces: the browser roles can't write orders, stories or
-- illustrations even if a policy is added by mistake later.
revoke insert, update, delete on public.orders, public.stories, public.illustrations from anon, authenticated;
revoke all on public.profiles from anon;
revoke insert, delete on public.profiles from authenticated;

-- ─────────────────────────────────────────────────────────────
-- 3. Functions
-- ─────────────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, provider)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_app_meta_data ->> 'provider'
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- rls_auto_enable exists in production only (created in the dashboard).
do $$
begin
  if exists (
    select 1 from pg_proc
    where proname = 'rls_auto_enable' and pronamespace = 'public'::regnamespace
  ) then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 4. Rate limits (server only)
-- ─────────────────────────────────────────────────────────────

-- key is a sha256 hash of "user:<id>" or "ip:<address>", never the raw value.
create table if not exists public.rate_limits (
  bucket text not null,
  key text not null,
  day date not null default (now() at time zone 'Asia/Kolkata')::date,
  count integer not null default 0,
  primary key (bucket, key, day)
);
alter table public.rate_limits enable row level security;
-- No policies: only the service role (which bypasses RLS) touches this table.
revoke all on public.rate_limits from anon, authenticated;

-- Atomically counts one use. Returns true if this use is within the limit.
create or replace function public.consume_rate_limit(p_bucket text, p_key text, p_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  used integer;
begin
  insert into public.rate_limits as r (bucket, key, day, count)
  values (p_bucket, p_key, (now() at time zone 'Asia/Kolkata')::date, 1)
  on conflict (bucket, key, day) do update set count = r.count + 1
  returning r.count into used;
  return used <= p_limit;
end;
$$;

revoke execute on function public.consume_rate_limit(text, text, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer) to service_role;

-- ─────────────────────────────────────────────────────────────
-- 5. Storage: private buckets, server-only writes
-- ─────────────────────────────────────────────────────────────

-- PDFs stay in `storybooks`, now private. Owners get them through
-- /api/books/<id>/pdf, which checks the order and signs a short URL.
update storage.buckets set public = false where id = 'storybooks';

drop policy if exists "Allow public reads"   on storage.objects;
drop policy if exists "Allow public uploads" on storage.objects;
drop policy if exists "Allow public updates" on storage.objects;
-- Production has an "allow all" policy on storage.buckets (anyone could
-- create or change buckets).
drop policy if exists "allow all" on storage.buckets;

-- Child photos and avatars: private, 5 MB, images only. Files live under
-- <user id>/..., are read through short signed URLs and are deleted after
-- 7 days by the daily `child-photos/cleanup` job.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('child-photos', 'child-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- No storage.objects policies are created for either bucket: anon and
-- signed-in browsers can't list, upload, change or read files directly.
