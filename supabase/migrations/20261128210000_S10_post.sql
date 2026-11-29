-- S10 · StoryGennie Post
--
-- A Post is a storybook order (flavour 'post') with a delivery: who it is to
-- and from, where it goes, and the date and time it is delivered. Occasions
-- are topics of the 'post' flavour; their prompt_template is the story world
-- ({{from}} is the sender, {{custom}} the parent's own moment).
-- post_deliveries.version goes up on every edit, so a scheduled job that
-- wakes up for an older version does nothing (edits and cancels win).
-- OI-07 lean: email first; channel 'whatsapp' is allowed by the schema but
-- has no provider yet.

update public.flavours set active = true where slug = 'post';

create table if not exists public.post_deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  occasion text not null,
  to_name text not null,
  from_name text not null,
  note text not null default '',
  channel text not null default 'email' check (channel in ('email', 'whatsapp')),
  recipient text not null,
  deliver_at timestamptz not null,
  time_zone text not null default 'Asia/Kolkata',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'sent', 'cancelled', 'failed')),
  version integer not null default 1,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists post_deliveries_due_idx on public.post_deliveries (deliver_at) where status = 'scheduled';

alter table public.post_deliveries enable row level security;
revoke all on public.post_deliveries from anon, authenticated;

insert into public.topics (flavour, slug, title, age_min, age_max, tagline, ask_phrase, summary, prompt_template, sort) values
  ('post', 'birthday', 'A birthday', 2, 10, 'Arrives the morning of their birthday', 'a birthday',
   'A birthday story with them as the hero, delivered the morning of the big day.',
   $q$A birthday morning adventure: a surprise from {{from}}, a cake, friends and family, and a wish that comes true in a funny, kind way.$q$, 1),
  ('post', 'diwali', 'Diwali', 2, 10, 'From family near or far', 'Diwali',
   'A Diwali story with diyas, rangoli and sweets, posted to arrive on the day.',
   $q$Diwali night: diyas on the rooftop, rangoli at the door, sweets from {{from}}, and a little light that needs the child's help to shine.$q$, 2),
  ('post', 'first-day-of-school', 'First day of school', 3, 7, 'Read it the night before', 'the first day of school',
   'A brave first-day story, posted to arrive the evening before school starts.',
   $q$The night before the first day of school: packing the bag, a kind teacher, a new friend, and a note of love from {{from}}.$q$, 3),
  ('post', 'new-baby-sibling', 'A new baby sibling', 2, 8, 'Big brother, big sister, big hero', 'a new baby sibling',
   'A story for the new big brother or sister, so they feel loved too.',
   $q$Meeting the new baby: the child is the brave, kind big sibling and is just as loved, with a message from {{from}}.$q$, 4),
  ('post', 'scared-of-the-dark', 'Scared of the dark', 3, 8, 'A brave bedtime, in their own story', 'a brave bedtime',
   'A calm bedtime story where shadows turn out to be friends, posted for bedtime.',
   $q$A calm bedtime: shadows turn out to be friendly things, a night light glows, and {{from}} sends a goodnight wish. Nothing frightening appears.$q$, 5),
  ('post', 'raksha-bandhan', 'Raksha Bandhan', 3, 10, 'A story about the two of them', 'Raksha Bandhan',
   'A Raksha Bandhan story about the two of them, posted for the day.',
   $q$Raksha Bandhan: tying the rakhi, sweets, a small adventure where the siblings look after each other, with love from {{from}}.$q$, 6),
  ('post', 'moving-home', 'Moving to a new home', 3, 10, 'New room, new street, same hero', 'moving to a new home',
   'A story about a new home, new room and new street, posted for moving day.',
   $q$Moving day: saying goodbye to the old home, exploring the new room and street, finding new favourites, with a welcome note from {{from}}.$q$, 7),
  ('post', 'something-else', 'Something else', 2, 10, 'A new pet, a hospital visit, just because', 'something special',
   'A story for any moment you choose.',
   $q${{custom}}. A warm, happy adventure about this moment, with love from {{from}}.$q$, 8)
on conflict (flavour, slug) do nothing;
