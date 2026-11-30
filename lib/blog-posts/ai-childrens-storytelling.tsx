import Link from 'next/link'
import { Faq, InlineCta, ShortAnswer, Steps, Toc } from './parts'

/** Full article: "How AI is Changing Children’s Storytelling in India" */
export default function AiChildrensStorytellingContent() {
  return (
    <>
      <ShortAnswer>
        <p>
          AI lets a family make a picture book that is written for one child: their name, their age, the things they
          love and the places they know. A language model writes the story at the right reading level, and an image
          model paints the pictures in a consistent style, so a book that once needed a writer and an illustrator can
          be made in minutes.
        </p>
        <p>
          It works best as a starting point for reading together, not a replacement for it. A good AI storybook is
          safe, age-appropriate, private, and easy for a parent to check before a child sees it.
        </p>
      </ShortAnswer>

      <Toc
        items={[
          ['what-changed', 'What has actually changed'],
          ['how-a-book-is-made', 'How an AI storybook is made, step by step'],
          ['india', 'Why it matters for Indian families'],
          ['what-ai-cannot-do', 'What AI cannot do (and should not try to)'],
          ['checklist', 'A checklist for choosing an AI storybook'],
          ['faq', 'Questions parents ask'],
        ]}
      />

      <p>
        For most of history a children’s book has been written once and printed many times. Every child who opened it
        met the same hero, in the same town, doing the same things. That is still wonderful, and nothing here is a
        reason to stop reading the classics. But it means very few children ever see a book character who shares their
        name, looks a little like them, eats the food they eat, or lives in a city like theirs.
      </p>
      <p>
        Generative AI changes the economics of that. When a story and its pictures can be made for one child at a time,
        a book can be personal without being expensive. This article explains what that looks like in practice, where
        it helps, and where a parent should still be in charge.
      </p>

      <h2 id="what-changed">🤖 What has actually changed</h2>
      <p>Personalised books are not new. The older kind swapped a name into a fixed template: “Once upon a time, ____ went to the park.” The pictures were the same for every child, and the story did not change with age or interests.</p>
      <p>An AI storybook is different in three ways:</p>
      <ul>
        <li>
          <strong>The whole story is written fresh.</strong> The plot is built around what the child loves, whether
          that is cricket, trains, dinosaurs, baking with Nani or a pet cat called Biscuit.
        </li>
        <li>
          <strong>The writing matches the reader.</strong> A two-year-old gets a few short, rhythmic sentences on each
          page. An eight-year-old gets a longer adventure with a plan, a problem and a real ending.
        </li>
        <li>
          <strong>The pictures are painted for this story.</strong> The child appears as the main character on every
          illustrated page, in one chosen art style, so the book feels like a book and not a collage.
        </li>
      </ul>

      <h2 id="how-a-book-is-made">📖 How an AI storybook is made, step by step</h2>
      <p>Here is how a StoryGennie book comes together. Other services differ in the details, but the shape is similar.</p>
      <Steps
        steps={[
          {
            title: 'A parent fills in one sentence',
            body: 'The child’s name, age, what they love and where the story happens. You can also say whether the hero is a girl or a boy, or leave it out and the story uses “they”.',
          },
          {
            title: 'An optional photo becomes a storybook character',
            body: 'If you add a clear photo, it is turned into an illustrated version of your child first, so you can see the character before the story is made. No photo? The character is drawn from your words instead.',
          },
          {
            title: 'The story is written for their age',
            body: 'Younger children get shorter books with a picture on every page. Children aged 8 to 10 get a 10-page story with longer text, and pictures on alternate pages, like a first chapter book.',
          },
          {
            title: 'The pages are painted in one style',
            body: 'You pick a picture style, such as Soft Watercolour or Folk Bright, and every page follows it.',
          },
          {
            title: 'You see the first two pages free',
            body: 'The preview shows the opening pages with words and pictures, so you can judge the story and the likeness before paying for the rest.',
          },
          {
            title: 'The finished book is ready to read or print',
            body: 'Read it online with a read-aloud voice that highlights each word, or download a square, print-ready PDF.',
          },
        ]}
      />

      <InlineCta href="/" label="Try the free 2-page preview ✨" note="No payment needed to see the first pages." />

      <h2 id="india">🇮🇳 Why it matters for Indian families</h2>
      <p>
        Many picture books sold in India are written for children somewhere else. The parks, the weather, the names
        and the food are rarely Indian. That is fine as a window on the world, but children also need mirrors: stories
        where the hero could be them.
      </p>
      <p>AI makes it practical to tell those stories at small scale:</p>
      <ul>
        <li>
          <strong>Familiar places.</strong> A monsoon walk in Mumbai, a kite festival on a Jaipur rooftop or a train
          journey to grandparents in Kerala.
        </li>
        <li>
          <strong>Family words.</strong> Nani, Dadi, Ba and Paati are not translated into “Grandma”. Children notice
          when the book uses the word they use at home.
        </li>
        <li>
          <strong>Festivals and moments.</strong> A Diwali story, a Raksha Bandhan story for a brother and sister, or a
          first-day-of-school story the night before school starts.
        </li>
        <li>
          <strong>Two languages.</strong> For families who live abroad, a{' '}
          <Link href="/heritage">Heritage book</Link> puts every line in Hindi, Gujarati or Tamil alongside English, so
          a grandparent and grandchild can read the same page.
        </li>
      </ul>
      <p>
        The same idea works in the other direction. Families in the United States and the United Kingdom get books
        written in American or British English, set in places that feel like home there. You can see those versions on
        the <Link href="/us">US</Link> and <Link href="/uk">UK</Link> pages.
      </p>

      <h2 id="what-ai-cannot-do">⚖️ What AI cannot do (and should not try to)</h2>
      <p>It is worth being honest about the limits.</p>
      <ul>
        <li>
          <strong>It does not replace reading together.</strong> The value of a bedtime story is mostly the lap, the
          voice and the questions. A personalised book is a reason to sit down together, not a screen to hand over.
        </li>
        <li>
          <strong>It is not perfect.</strong> AI pictures can get small things wrong, like a hand or a background
          detail. That is why a preview matters, and why a good service fixes a likeness that is not right.
        </li>
        <li>
          <strong>It should not give advice.</strong> A story can help a child talk about potty training or a new
          baby, but it is not medical or psychological guidance. StoryGennie’s{' '}
          <Link href="/helpers">Helper books</Link> are written to be calm and encouraging, never shaming or scary, and
          they make no health claims.
        </li>
        <li>
          <strong>It should not follow strange instructions.</strong> Names and interests typed by a parent are treated
          as story details only. A well-built system keeps them separate from its own instructions.
        </li>
      </ul>

      <h2 id="checklist">✅ A checklist for choosing an AI storybook</h2>
      <p>Before you pay for any AI-made book, check these:</p>
      <ol>
        <li>
          <strong>Can you see it first?</strong> A free preview of real pages is the simplest way to judge quality.
        </li>
        <li>
          <strong>Is the photo optional, and what happens to it?</strong> StoryGennie uses a photo only to draw the
          character, deletes it within 7 days, and never uses it to train AI. The details are on the{' '}
          <Link href="/privacy">privacy page</Link>.
        </li>
        <li>
          <strong>Is the writing pitched for your child’s age?</strong> Ask what changes between a toddler’s book and
          an eight-year-old’s.
        </li>
        <li>
          <strong>Does the character stay the same on every page?</strong> Look at the preview pages side by side.
        </li>
        <li>
          <strong>Can you print it well?</strong> A square, print-ready PDF prints cleanly at home or at a local print
          shop.
        </li>
        <li>
          <strong>What if it is not right?</strong> StoryGennie repaints the character free if it does not look like
          your child, and refunds within 7 days if it still is not right. See the{' '}
          <Link href="/refunds">refund policy</Link>.
        </li>
      </ol>

      <Faq
        items={[
          [
            'Is an AI storybook safe for young children?',
            'It should be, if the service writes for a set age, avoids frightening or unsuitable content and lets a parent see pages before the child does. StoryGennie checks stories to be age-appropriate and shows a free 2-page preview first.',
          ],
          [
            'Do I need to upload a photo of my child?',
            'No. Without a photo, the character is drawn from the details you give. With a photo, it is first turned into a storybook version of your child that you can see before the story is made, and the photo is deleted within 7 days.',
          ],
          [
            'What ages are AI storybooks good for?',
            'StoryGennie books are written for ages 2 to 10. Toddlers get short sentences and a picture on every page. Children aged 8 to 10 get a 10-page story with more text on each page.',
          ],
          [
            'Can I get the story in an Indian language?',
            'Main books are written in English. Heritage books are bilingual, with every line in Hindi, Gujarati or Tamil and in English.',
          ],
          [
            'Can I print an AI storybook?',
            'Yes. Every StoryGennie book comes as a square, print-ready PDF that you can print at home or at a print shop, as well as an online reader with read-aloud.',
          ],
        ]}
      />

      <h2>🌱 The bottom line</h2>
      <p>
        AI has not changed what makes a children’s story good: warmth, a little bravery, a satisfying ending and a
        grown-up reading along. What it has changed is who gets to be the hero. Now that can be your child, in a
        place they know, in words pitched for their age.{' '}
        <Link href="/">Start with their name</Link> and see the first two pages free.
      </p>
    </>
  )
}
