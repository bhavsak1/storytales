-- Baseline: mirrors the production schema of the `storytales` Supabase project
-- as it was on 2026-11-28 (captured read-only). Security fixes (RLS, foreign
-- keys, private photo bucket) are deliberately NOT here; they come in S2 as
-- their own migration so production can be upgraded step by step.

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid() references auth.users (id),
  created_at timestamptz not null default now(),
  email text,
  full_name text,
  avatar_url text,
  provider text,
  updated_at timestamptz
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  child_name text,
  child_age text,
  interests text,
  theme text,
  delivery_type text,
  status text default 'pending',
  amount bigint default 0,
  custom_prompt text,
  photo_url text,
  user_id uuid default auth.uid(),
  book_type text default 'storybook',
  razorpay_order_id text,
  payment_id text,
  payment_status text default 'pending'
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id uuid default gen_random_uuid(),
  title text,
  pages_json jsonb,
  character_seed text,
  status text default 'generating',
  pdf_url text
);

create table if not exists public.illustrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  story_id uuid default gen_random_uuid(),
  order_id uuid default gen_random_uuid(),
  page_number integer,
  image_url text,
  prompt_used text,
  status text default 'generating'
);

-- Profile row for every new auth user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Storage: one public bucket for PDFs, photos and avatars (as in production)
insert into storage.buckets (id, name, public)
values ('storybooks', 'storybooks', true)
on conflict (id) do nothing;

create policy "Allow public reads" on storage.objects
  for select using (bucket_id = 'storybooks');
create policy "Allow public uploads" on storage.objects
  for insert with check (bucket_id = 'storybooks');
create policy "Allow public updates" on storage.objects
  for update using (bucket_id = 'storybooks');
