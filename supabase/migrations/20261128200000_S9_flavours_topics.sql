-- S9 · Flavour framework + Helper books
--
-- flavours: story, post, helper, heritage. One engine; a flavour changes the
--   prompt template, the questions asked and the extras in the book.
-- topics: one row per flavour topic (8 Helper topics here). The prompt
--   template, the extra questions and the book extras (reward chart, "For
--   grown-ups" page) live here so the owner can edit them without a deploy.
--   The safety rules (calm, never shaming, no medical claims) are fixed in
--   code (lib/helper-prompts.ts) and always wrap the template.
-- Placeholders in prompt_template: {{child}} {{word}} {{comfort}} {{worry}}
--   {{routine}}. Each becomes the family's answer inside its own tag.
-- Public pages read topics with the anon key, but only the public columns:
--   prompt_template is readable by the server (service role) alone.
-- orders: which flavour and topic a book was made with.

create table if not exists public.flavours (
  slug text primary key check (slug in ('story', 'post', 'helper', 'heritage')),
  name text not null,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

insert into public.flavours (slug, name, active) values
  ('story', 'Storybook', true),
  ('post', 'StoryGennie Post', false),
  ('helper', 'StoryGennie Helpers', true),
  ('heritage', 'StoryGennie Heritage', false)
on conflict (slug) do nothing;

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  flavour text not null references public.flavours(slug),
  slug text not null check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null,
  age_min integer not null check (age_min between 1 and 12),
  age_max integer not null check (age_max between age_min and 12),
  tagline text not null default '',
  ask_phrase text not null default '',
  summary text not null default '',
  prompt_template text not null,
  questions jsonb not null default '[]'::jsonb,
  extras jsonb not null default '{}'::jsonb,
  sort integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (flavour, slug)
);

alter table public.flavours enable row level security;
alter table public.topics enable row level security;
revoke all on public.flavours from anon, authenticated;
revoke all on public.topics from anon, authenticated;

grant select on public.flavours to anon, authenticated;
create policy "flavours are public" on public.flavours for select to anon, authenticated using (true);

grant select (id, flavour, slug, title, age_min, age_max, tagline, ask_phrase, summary, questions, extras, sort, active)
  on public.topics to anon, authenticated;
create policy "active topics are public" on public.topics for select to anon, authenticated using (active);

alter table public.orders
  add column if not exists flavour text not null default 'story' references public.flavours(slug),
  add column if not exists topic_slug text;

insert into public.topics (flavour, slug, title, age_min, age_max, tagline, ask_phrase, summary, prompt_template, questions, extras, sort) values
  ('helper', $q$potty-training$q$, $q$Potty training$q$, 2, 4, $q$trying, oops, hooray$q$, $q$is learning to use the potty$q$, $q$A picture book where your child is the one who learns to use the potty, in your family's own words, with a printable star chart for every try.$q$,
   $q$Topic: learning to use the potty.
Story arc, one step per page:
1. {{child}} feels the body's signal and says the family's word {{word}}.
2. With {{comfort}} close by, {{child}} walks to the potty and sits down.
3. The tricky part, {{worry}}, comes up. Show it as small and manageable; {{child}} and {{comfort}} name the feeling together.
4. {{child}} tries. If there is an oops, a grown-up says calmly that it is okay and they will try again.
5. {{child}} manages it and feels proud. The family celebrates the try.
6. A cosy ending that fits the family's routine: {{routine}}.
Never mention punishment, nappies being for babies, or comparison with other children.$q$,
   $q$[{"key": "word", "lead": "At home we say", "placeholder": "susu"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["the loud flush", "stopping to play", "at night", "outside home"]}, {"key": "routine", "lead": "We usually try", "placeholder": "after waking up and before bath"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s Brave Potty Chart", "subtitle": "one star for every try", "rows": []}, "grown_ups": ["Read it together at the same time each day, so it becomes part of the routine.", "Praise the try, not the result. Let {child} flush when ready.", "Accidents are part of learning. A calm \"that's okay, we'll try again\" helps more than a fuss.", "Every child gets there at their own pace. If you are worried, talk to your doctor."]}$q$::jsonb, 1),
  ('helper', $q$brushing-teeth$q$, $q$Brushing teeth$q$, 2, 5, $q$the two-minute game$q$, $q$is learning to brush their teeth$q$, $q$A story where your child turns brushing into a two-minute game, with the family's own words and a morning-and-night star chart.$q$,
   $q$Topic: brushing teeth.
Story arc, one step per page:
1. It is {{word}}. {{child}} picks up the toothbrush, with {{comfort}} watching.
2. {{child}} gets everything ready, step by step: brush, a little toothpaste, water.
3. The tricky part, {{worry}}, comes up. {{child}} finds a playful way through it.
4. {{child}} brushes the top teeth, the bottom teeth, the front and the back, like a counting game.
5. Rinse and a big sparkly smile in the mirror. {{child}} feels proud.
6. A cosy ending that fits the family's routine: {{routine}}.
Never describe teeth as rotten, dirty or scary, and make no health claims.$q$,
   $q$[{"key": "word", "lead": "At home we call it", "placeholder": "brushy time"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["the toothpaste taste", "brushing long enough", "opening wide", "at bedtime"]}, {"key": "routine", "lead": "We brush", "placeholder": "after breakfast and before bed"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s Sparkly Teeth Chart", "subtitle": "a star for every brush", "rows": ["Morning", "Night"]}, "grown_ups": ["Brush together: children copy what they see.", "A song or a sand timer makes two minutes feel like a game.", "Let {child} have a turn first, then a grown-up finishes the job.", "For advice about teeth or toothpaste, ask your dentist."]}$q$::jsonb, 6),
  ('helper', $q$scared-of-the-dark$q$, $q$Scared of the dark$q$, 3, 7, $q$a brave bedtime$q$, $q$feels scared of the dark at bedtime$q$, $q$A calm bedtime story where your child finds their own way to feel brave in the dark, with a star chart for brave bedtimes.$q$,
   $q$Topic: feeling scared of the dark.
Story arc, one step per page:
1. The bedtime routine: {{routine}}. {{child}} hugs {{comfort}}.
2. The lights go down and the tricky part, {{worry}}, appears.
3. {{child}} names the feeling: a little scared. A grown-up listens and says it is okay to feel that way.
4. {{child}} switches on {{word}} and looks closely: the shadow or sound turns out to be something ordinary and friendly.
5. {{child}} chooses a brave thing to do, like taking slow breaths with {{comfort}}.
6. {{child}} falls asleep feeling safe and proud.
No monsters, ghosts or anything frightening ever actually appears. Never call the child silly for being scared.$q$,
   $q$[{"key": "word", "lead": "At home we call the night light", "placeholder": "Chanda"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["shadows on the wall", "noises at night", "being alone in the room", "waking up at night"]}, {"key": "routine", "lead": "Our bedtime is", "placeholder": "bath, milk, two stories, lights out"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s Brave Bedtime Chart", "subtitle": "a star for every brave bedtime", "rows": []}, "grown_ups": ["Read it at bedtime, in the same calm voice each night.", "Take the worry seriously. \"It's a bit scary, and you're safe\" works better than \"there's nothing there\".", "Let {child} choose one brave thing to try, like a dimmer light or the door a little open.", "If fears stop your child sleeping for a long time, talk to your doctor."]}$q$::jsonb, 2),
  ('helper', $q$new-baby-sibling$q$, $q$New baby sibling$q$, 2, 6, $q$still loved, now a big one$q$, $q$is becoming a big brother or sister$q$, $q$A story where your child meets the new baby and finds out they are still just as loved, with a star chart for helping hands.$q$,
   $q$Topic: becoming a big sibling.
Story arc, one step per page:
1. {{child}} and {{comfort}} get ready to meet the new baby.
2. The baby arrives. The baby will call {{child}} {{word}}.
3. The tricky part, {{worry}}, comes up. {{child}} feels left out or cross, and that feeling is accepted kindly.
4. A grown-up makes time just for {{child}}: {{routine}}. {{child}} is just as loved as before.
5. {{child}} finds a small way to help or make the baby smile.
6. {{child}} feels proud to be {{word}}, and loved.
Never suggest the child must be good to be loved, and never make the baby a problem to fix.$q$,
   $q$[{"key": "word", "lead": "The baby will call them", "placeholder": "Didi"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["sharing Mummy and Papa", "the baby crying", "being asked to be quiet", "feeling left out"]}, {"key": "routine", "lead": "Our special time together is", "placeholder": "a story before bed"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s Big Helper Chart", "subtitle": "a star for every helping hand", "rows": []}, "grown_ups": ["Read it together before and after the baby arrives.", "Mixed feelings are normal. Let {child} say \"I don't like it when the baby cries\" without being told off.", "Keep a little special time for {child} every day, even ten minutes.", "Stars are for helping, never for being \"good\" with the baby. {child} is loved either way."]}$q$::jsonb, 3),
  ('helper', $q$first-day-of-school$q$, $q$First day of school$q$, 3, 6, $q$what happens, who picks you up$q$, $q$is starting school soon$q$, $q$A step-by-step story of the first school day, from the goodbye at the gate to who picks your child up, with a star chart for school days.$q$,
   $q$Topic: the first day of school.
Story arc, one step per page:
1. The morning: {{child}} gets ready for {{word}}, with {{comfort}} in the bag.
2. Arriving at the gate. The tricky part, {{worry}}, comes up and {{child}} names the feeling.
3. A short, warm goodbye, and a kind teacher says hello.
4. What happens at school, step by step: a song, play time, lunch, a story.
5. {{child}} makes a small friend or does one brave thing.
6. Home time: {{routine}}. {{child}} feels proud and tells the family about the day.
Never make school sound scary, and the grown-up always comes back exactly as promised.$q$,
   $q$[{"key": "word", "lead": "At home we call school", "placeholder": "big school"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["saying goodbye at the gate", "not knowing anyone", "lunch time", "who picks them up"]}, {"key": "routine", "lead": "After school, they are picked up by", "placeholder": "Nani at the gate"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s School Days Chart", "subtitle": "a star for every school day", "rows": []}, "grown_ups": ["Read it a few times in the week before school starts.", "Keep goodbyes short and warm, and always say who is picking up.", "Ask about one nice thing from the day, not \"were you good?\"", "Some children need a few weeks to settle. Teachers can help you plan."]}$q$::jsonb, 4),
  ('helper', $q$doctor-or-dentist$q$, $q$Doctor or dentist$q$, 3, 7, $q$step by step, nothing scary$q$, $q$has a doctor or dentist visit coming up$q$, $q$A gentle story that walks your child through a doctor or dentist visit step by step, with nothing scary in it.$q$,
   $q$Topic: a visit to the doctor or dentist.
Story arc, one step per page:
1. {{child}} and {{comfort}} go to see {{word}}.
2. The waiting room: {{child}} looks around and finds things to notice.
3. The tricky part, {{worry}}, comes up. {{child}} names the feeling and takes slow breaths with {{comfort}}.
4. {{word}} explains each step in friendly words before doing it. It is quick and then it is done.
5. {{child}} did it and feels proud. {{word}} says well done.
6. After the visit: {{routine}}.
No needles, blood or pain shown close up. No medical claims, diagnoses or promises about how it will feel.$q$,
   $q$[{"key": "word", "lead": "At home we call the doctor", "placeholder": "Doctor Aunty"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["the waiting room", "opening wide", "the funny tools", "an injection"]}, {"key": "routine", "lead": "After the visit we usually", "placeholder": "go for a walk in the park"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s Brave Check-up Chart", "subtitle": "a star for every brave step", "rows": []}, "grown_ups": ["Read it a few days before the visit, and again on the day.", "Be honest and simple. Avoid promises like \"it won't hurt at all\".", "Let {child} bring {comfort}, and practise \"opening wide\" at home as a game.", "This book is general guidance, not medical advice. Ask your doctor or dentist about your child's visit."]}$q$::jsonb, 5),
  ('helper', $q$sharing-and-turns$q$, $q$Sharing & turns$q$, 3, 6, $q$both sides of the toy$q$, $q$is learning to share and take turns$q$, $q$A story that shows both sides of the toy, so your child finds out for themselves how turns work, with a star chart for every shared turn.$q$,
   $q$Topic: sharing and taking turns.
Story arc, one step per page:
1. {{child}} is playing happily with {{comfort}} and a favourite toy.
2. Someone else wants a turn: {{routine}}. The tricky part, {{worry}}, comes up.
3. {{child}} feels cross, and that feeling is named kindly. Show how the other child feels too.
4. {{child}} remembers the family's words {{word}} and has an idea.
5. Taking turns turns into a game that is more fun together.
6. {{child}} feels proud and everyone plays happily.
Never call the child selfish or naughty, and never make sharing a punishment.$q$,
   $q$[{"key": "word", "lead": "At home we say", "placeholder": "your turn, my turn"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["a favourite toy", "waiting for a turn", "playing with a cousin", "at the park"]}, {"key": "routine", "lead": "They often play with", "placeholder": "their cousin Riya"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s Taking Turns Chart", "subtitle": "a star for every turn shared", "rows": []}, "grown_ups": ["Talk about how both children feel, not who is right.", "A timer or \"five more swings\" makes waiting easier.", "It is fine for {child} to keep one special thing that is not for sharing.", "Notice and name it when {child} shares: \"You gave Riya a turn. She looks happy.\""]}$q$::jsonb, 7),
  ('helper', $q$moving-home$q$, $q$Moving home$q$, 3, 8, $q$goodbye, then new favourites$q$, $q$is moving to a new home$q$, $q$A story about saying goodbye to the old home and finding new favourites in the new one, in your family's own words.$q$,
   $q$Topic: moving to a new home.
Story arc, one step per page:
1. {{child}} and {{comfort}} say goodbye to favourite places in the old home.
2. Packing: {{child}} chooses special things to bring.
3. The tricky part, {{worry}}, comes up. {{child}} names the feeling, a little sad and a little curious.
4. Arriving at {{word}}. {{child}} explores, step by step.
5. The family does something cosy together: {{routine}}.
6. {{child}} finds new favourites and feels at home.
Never make the old home or the new one sound scary or bad.$q$,
   $q$[{"key": "word", "lead": "We call the new home", "placeholder": "the blue house"}, {"key": "comfort", "lead": "always carries", "placeholder": "Bholu the bear"}, {"key": "worry", "lead": "The tricky part is", "chips": ["leaving friends behind", "a new bedroom", "packing their things", "a new school"]}, {"key": "routine", "lead": "In the new home, the first thing we will do is", "placeholder": "put up the fairy lights"}]$q$::jsonb,
   $q${"chart": {"title": "{child}'s New Home Chart", "subtitle": "a star for every new favourite", "rows": []}, "grown_ups": ["Read it before the move and in the first weeks after.", "Let {child} pack one box of special things to open first.", "Saying goodbye to the old home, room by room, can help.", "Feeling sad about the move is normal, for grown-ups too."]}$q$::jsonb, 8)
on conflict (flavour, slug) do nothing;
