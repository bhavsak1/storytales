-- S11 · Heritage edition
--
-- Bilingual books: each page has the family-language line (script), its
-- pronunciation in English letters (translit) and the English line.
-- glossaries: the words a language pack prefers, shown under each page.
--   OI-09: to be checked by a native speaker per language before launch.
-- voice_recordings: a grandparent reads each page by private link; the
--   audio lives in the private `voices` bucket (server access only).
-- OI-08 lean: Hindi, Gujarati, Tamil first.

update public.flavours set active = true where slug = 'heritage';

create table if not exists public.glossaries (
  id uuid primary key default gen_random_uuid(),
  lang text not null check (lang in ('hi', 'gu', 'ta')),
  word text not null,
  translit text not null,
  english text not null,
  sort integer not null default 0,
  unique (lang, word)
);
alter table public.glossaries enable row level security;
revoke all on public.glossaries from anon, authenticated;
grant select on public.glossaries to anon, authenticated;
create policy "glossaries are public" on public.glossaries for select to anon, authenticated using (true);

create table if not exists public.voice_recordings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  page integer not null check (page between 1 and 40),
  path text not null,
  duration_ms integer not null default 0 check (duration_ms between 0 and 120000),
  created_at timestamptz not null default now(),
  unique (order_id, page)
);
alter table public.voice_recordings enable row level security;
revoke all on public.voice_recordings from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voices', 'voices', false, 3145728, array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav'])
on conflict (id) do nothing;

insert into public.glossaries (lang, word, translit, english, sort) values
  ('hi', 'नानी', 'Nani', 'grandma (mum''s mum)', 1),
  ('hi', 'दादी', 'Dadi', 'grandma (dad''s mum)', 2),
  ('hi', 'नाना', 'Nana', 'grandpa (mum''s dad)', 3),
  ('hi', 'दादा', 'Dada', 'grandpa (dad''s dad)', 4),
  ('hi', 'दीया', 'diya', 'lamp', 5),
  ('hi', 'लड्डू', 'laddoo', 'round sweet', 6),
  ('hi', 'घर', 'ghar', 'home', 7),
  ('hi', 'प्यार', 'pyaar', 'love', 8),
  ('hi', 'देखो', 'dekho', 'look', 9),
  ('hi', 'त्योहार', 'tyohaar', 'festival', 10),
  ('hi', 'कहानी', 'kahani', 'story', 11),
  ('hi', 'दोस्त', 'dost', 'friend', 12),
  ('gu', 'બા', 'Ba', 'grandma', 1),
  ('gu', 'બાપુજી', 'Bapuji', 'grandpa', 2),
  ('gu', 'નાની', 'Nani', 'grandma (mum''s mum)', 3),
  ('gu', 'દાદા', 'Dada', 'grandpa', 4),
  ('gu', 'દીવો', 'divo', 'lamp', 5),
  ('gu', 'લાડુ', 'ladu', 'round sweet', 6),
  ('gu', 'ઘર', 'ghar', 'home', 7),
  ('gu', 'પ્રેમ', 'prem', 'love', 8),
  ('gu', 'જુઓ', 'juo', 'look', 9),
  ('gu', 'તહેવાર', 'tahevar', 'festival', 10),
  ('gu', 'વાર્તા', 'varta', 'story', 11),
  ('gu', 'મિત્ર', 'mitra', 'friend', 12),
  ('ta', 'பாட்டி', 'Paatti', 'grandma', 1),
  ('ta', 'தாத்தா', 'Thaatha', 'grandpa', 2),
  ('ta', 'அம்மம்மா', 'Ammamma', 'grandma (mum''s mum)', 3),
  ('ta', 'விளக்கு', 'vilakku', 'lamp', 4),
  ('ta', 'லட்டு', 'laddu', 'round sweet', 5),
  ('ta', 'வீடு', 'veedu', 'home', 6),
  ('ta', 'அன்பு', 'anbu', 'love', 7),
  ('ta', 'பார்', 'paar', 'look', 8),
  ('ta', 'பண்டிகை', 'pandigai', 'festival', 9),
  ('ta', 'கதை', 'kadhai', 'story', 10),
  ('ta', 'நண்பன்', 'nanban', 'friend', 11)
on conflict (lang, word) do nothing;
