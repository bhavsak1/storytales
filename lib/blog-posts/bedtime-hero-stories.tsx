import Link from 'next/link'
import { Faq, InlineCta, ShortAnswer, Steps, Toc } from './parts'

/** Full article: "Bedtime Stories That Make Your Kids the Hero — Every Night" */
export default function BedtimeHeroStoriesContent() {
  return (
    <>
      <ShortAnswer>
        <p>
          A good bedtime story with your child as the hero is calm, short enough to finish before eyes close, and ends
          somewhere safe and cosy. Make the adventure gentle, put their real comforts in it (a favourite toy, the people
          they love), and finish with them back home and sleepy.
        </p>
        <p>
          You can tell one from your head tonight using the simple recipe below, or make an illustrated book of it with
          StoryGennie and read the first two pages free.
        </p>
      </ShortAnswer>

      <Toc
        items={[
          ['why-hero', 'Why bedtime is the right time for a hero story'],
          ['recipe', 'A simple recipe for a bedtime hero story'],
          ['ideas', 'Twelve bedtime story ideas starring your child'],
          ['routine', 'Fitting it into a bedtime routine'],
          ['make-a-book', 'Making it into a real book'],
          ['faq', 'Questions parents ask'],
        ]}
      />

      <p>
        Bedtime is the one part of the day when many families sit still together. Phones go down, the lights get lower
        and there is time for a story. If that story stars your child, it becomes a little ritual of its own: they get
        to be brave and clever for ten minutes, and then they get to rest.
      </p>

      <h2 id="why-hero">🌙 Why bedtime is the right time for a hero story</h2>
      <ul>
        <li>
          <strong>It ends the day on a win.</strong> Whatever happened at school, in the story they were kind, brave or
          clever. That is a nice thought to fall asleep on.
        </li>
        <li>
          <strong>It makes the routine something to look forward to.</strong> “Is it story time?” is an easier question
          than “Do I have to go to bed?”
        </li>
        <li>
          <strong>It gives worries somewhere to go.</strong> A child who is nervous about tomorrow can watch their story
          self handle something similar, safely, and talk about it if they want to.
        </li>
        <li>
          <strong>It is time together.</strong> The story is the excuse; the closeness is the point.
        </li>
      </ul>

      <h2 id="recipe">🧁 A simple recipe for a bedtime hero story</h2>
      <p>You do not need to be a writer. This shape works for almost any bedtime story:</p>
      <Steps
        steps={[
          { title: 'Start somewhere safe and familiar', body: 'Their bedroom, Nani’s balcony, the park near home. Name it.' },
          { title: 'Add a small, gentle wish or problem', body: 'A lost star, a sleepy moon that cannot find its way, a puppy who wants to be found. Nothing scary.' },
          { title: 'Let them solve it their way', body: 'Use the things they love. A child who loves trains takes the night train to the moon. A child who loves baking makes cloud cookies.' },
          { title: 'Bring in a comfort', body: 'Their real teddy, blanket or pet comes along for the adventure.' },
          { title: 'Slow it down', body: 'Each page a little quieter: yawns, soft lights, slower steps.' },
          { title: 'End at home, in bed', body: 'Back where they started, warm and proud, eyes closing. “And that is where the story ends, until tomorrow.”' },
        ]}
      />
      <p>
        Two tips: keep the exciting part early, and keep the last few pages very calm. Bedtime stories are the opposite of
        cliffhangers.
      </p>

      <h2 id="ideas">💡 Twelve bedtime story ideas starring your child</h2>
      <ol>
        <li><strong>The moon’s missing glow:</strong> your child helps the moon find its light, one lamp at a time across the city.</li>
        <li><strong>The night train to Nani’s:</strong> a sleeper train journey through sleeping villages, arriving in time for a hug.</li>
        <li><strong>The firefly lantern:</strong> on a monsoon night, fireflies ask for help getting home before the rain.</li>
        <li><strong>The sleepy elephant:</strong> a baby elephant cannot sleep until your child sings it a song.</li>
        <li><strong>The cloud bakery:</strong> they bake soft cloud cookies that turn into dreams.</li>
        <li><strong>The star counter:</strong> a quiet rooftop adventure counting and naming stars.</li>
        <li><strong>The kite that would not come down:</strong> a gentle sky journey on the string of a festival kite.</li>
        <li><strong>The lighthouse keeper’s helper:</strong> guiding little boats home by a calm sea.</li>
        <li><strong>The teddy’s big day:</strong> their real toy has its own adventure and needs tucking in at the end.</li>
        <li><strong>The diya that stayed lit:</strong> a Diwali night story about keeping one small light glowing.</li>
        <li><strong>The snow-quiet street:</strong> for children in colder places, footprints in fresh snow and hot chocolate after.</li>
        <li><strong>The garden at night:</strong> owls, crickets and night flowers, and a friendly moth who shows the way back.</li>
      </ol>
      <p>
        Any of these can be shaped to what your child loves. Swap the train for a rocket, the elephant for a dinosaur,
        the city for a village.
      </p>

      <InlineCta href="/" label="Turn tonight’s idea into a picture book ✨" note="The first 2 pages are free to read." />

      <h2 id="routine">🛏️ Fitting it into a bedtime routine</h2>
      <ul>
        <li>
          <strong>Keep it short.</strong> For under-fives, a 6-page book is plenty. Older children can manage a longer
          story, but stop while they still want more.
        </li>
        <li>
          <strong>Read the same one often.</strong> Repetition is soothing. A child who knows the ending relaxes into it.
        </li>
        <li>
          <strong>Dim the screen or print it.</strong> If you read on a phone or tablet, turn the brightness down. Many
          families prefer a printed copy at bedtime.
        </li>
        <li>
          <strong>Let a grandparent read it.</strong> On a video call, or with a recording. Heritage books let a
          grandparent record each page in their own voice in the family language.
        </li>
        <li>
          <strong>Use a story for a hard night.</strong> If the dark is the problem, a{' '}
          <Link href="/helpers">Helper book about being scared of the dark</Link> lets them practise being brave, gently,
          with the family’s own words for their comfort toy and routine.
        </li>
      </ul>

      <h2 id="make-a-book">📖 Making it into a real book</h2>
      <p>
        Telling a story from your head is lovely. But some stories are worth keeping, and a child who can <em>see</em>{' '}
        themselves on the page often asks for it again and again. With StoryGennie:
      </p>
      <ul>
        <li>You fill in one sentence: their name, age, what they love and where the story happens.</li>
        <li>
          You can add a photo, which is first turned into a storybook version of your child so you can see the character
          before the story is made. Or skip the photo and the character is drawn from your words.
        </li>
        <li>You choose a picture style. Soft Watercolour and Nordic Calm (muted colours, soft pencil) suit bedtime well.</li>
        <li>You read the first two pages free, then unlock the whole book if you like it.</li>
        <li>
          At bedtime, read it in the online reader (it can read aloud, lighting up each word) or print the square PDF at
          home.
        </li>
      </ul>
      <p>
        Want the book to arrive at a particular moment, like the night before a birthday or the first day of school?{' '}
        <Link href="/post">StoryGennie Post</Link> sends it by email at the date and time you choose.
      </p>

      <Faq
        items={[
          [
            'How long should a bedtime story be?',
            'Short enough to finish calmly. For children under five, about six short pages is plenty. Older children can enjoy a longer story, but it helps to stop while they still want more.',
          ],
          [
            'What makes a good bedtime story for a toddler?',
            'A familiar setting, a small gentle problem, lots of repetition, a comfort toy or person, and an ending at home in bed. Avoid anything frightening or exciting in the last pages.',
          ],
          [
            'Can I make a bedtime story with my child as the main character?',
            'Yes. You can tell one using a simple recipe: safe start, gentle problem, they solve it their way, a comfort comes along, and it ends in bed. Or make an illustrated book with StoryGennie using their name, age and interests, and see the first two pages free.',
          ],
          [
            'Will a bedtime story with my child in it help them sleep?',
            'There are no promises, but a calm, predictable story read together is a common part of a soothing bedtime routine, and children often look forward to stories about themselves.',
          ],
          [
            'Can grandparents read the story too?',
            'Yes. Share the book by WhatsApp or email to read together on a video call. Heritage books also let a grandparent record each page in their own voice.',
          ],
        ]}
      />

      <h2>✨ The bottom line</h2>
      <p>
        The best bedtime story is the one your child asks for again. Make them the hero, keep it gentle, and end it at
        home. <Link href="/">Start with their name</Link> and see the first two pages free.
      </p>
    </>
  )
}
