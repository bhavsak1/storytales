import Link from 'next/link'
import { Faq, InlineCta, ShortAnswer, Toc } from './parts'

/** Full article: "Spark Your Child’s Imagination with AI-Powered Storybooks" */
export default function ImaginationAiStorybooksContent() {
  return (
    <>
      <ShortAnswer>
        <p>
          An AI storybook sparks imagination when the child helps shape it and plays with it afterwards, not when they
          just watch it appear. Let them choose the hero’s passion, the place and the picture style, then use the
          finished book as a springboard: guess what happens next, draw a missing page, act it out, or plan the sequel.
        </p>
        <p>The book is the starting line. The imagining happens in the conversations around it.</p>
      </ShortAnswer>

      <Toc
        items={[
          ['passive-or-active', 'Passive screen time or creative play?'],
          ['before', 'Before the book: let them design it'],
          ['during', 'While you read: questions that stretch thinking'],
          ['after', 'After the book: ten activities'],
          ['by-age', 'Ideas by age'],
          ['faq', 'Questions parents ask'],
        ]}
      />

      <p>
        Parents are right to ask whether AI makes children <em>less</em> imaginative. If a machine writes the story,
        what is left for the child to do? The answer depends entirely on how the book is used. Handed over as something
        to scroll past, it is just more content. Used as a story the child co-creates and then plays with, it can be a
        rich prompt for their own ideas.
      </p>

      <h2 id="passive-or-active">🎨 Passive screen time or creative play?</h2>
      <p>The difference is who is doing the thinking:</p>
      <ul>
        <li><strong>Passive:</strong> the child watches a story they had no part in, then moves on.</li>
        <li>
          <strong>Active:</strong> the child picks what the story is about, predicts what happens, notices details in the
          pictures, disagrees with the ending, and invents what comes next.
        </li>
      </ul>
      <p>
        A personalised book has an advantage here: it already contains your child’s ideas. Their favourite animal, their
        town, their best friend’s name. They have a stake in it, which makes them much more likely to argue with it, add
        to it and retell it.
      </p>

      <h2 id="before">🧩 Before the book: let them design it</h2>
      <p>Making the book together is the first creative exercise. Ask your child:</p>
      <ul>
        <li><strong>“What should you be really good at in this story?”</strong> Climbing, inventing, talking to animals, cricket, cooking.</li>
        <li><strong>“Where should it happen?”</strong> Under the sea, on a mountain, in Dadi’s village, on the moon, in your own school.</li>
        <li><strong>“Who comes with you?”</strong> A pet, a sibling, a dragon who is afraid of mice.</li>
        <li>
          <strong>“What should the pictures look like?”</strong> StoryGennie offers house styles such as Soft Watercolour,
          Folk Bright, Modern Bold and Nordic Calm. Let them choose.
        </li>
      </ul>
      <p>
        Older children can also choose whether the hero is a girl or a boy, or leave it open. If you add a photo, they
        get to see their storybook character before the story is made, which is usually a delighted moment and a good
        prompt for “what will this character do?”
      </p>

      <InlineCta href="/" label="Design their story together ✨" note="See the first 2 pages free." />

      <h2 id="during">💭 While you read: questions that stretch thinking</h2>
      <p>Pause on a page and try one of these. There are no wrong answers.</p>
      <ol>
        <li>“What do you think happens next?”</li>
        <li>“What would you have done instead?”</li>
        <li>“What is that character thinking right now?”</li>
        <li>“What can you hear in this picture? What can you smell?”</li>
        <li>“What is just outside the edge of the picture?”</li>
        <li>“If you could change one thing in this story, what would it be?”</li>
      </ol>
      <p>
        Questions like these turn listening into thinking: predicting, imagining other points of view, and noticing
        details. They are also simply fun.
      </p>

      <h2 id="after">✂️ After the book: ten activities</h2>
      <ol>
        <li><strong>Draw the missing page.</strong> Pick a moment the book skipped and draw it.</li>
        <li><strong>Make the sequel.</strong> Plan part two together, then make it as a new book.</li>
        <li><strong>Swap the ending.</strong> Tell the story again with a completely different ending.</li>
        <li><strong>Act it out.</strong> Use toys or costumes. Let them be the director.</li>
        <li><strong>Tell it from the sidekick’s view.</strong> How did the pet or the dragon see it?</li>
        <li><strong>Make a map.</strong> Draw the places in the story and the path the hero took.</li>
        <li><strong>Invent a new character.</strong> Who could turn up in the next adventure?</li>
        <li><strong>Write a letter to the hero.</strong> Or from the hero to someone in the family.</li>
        <li>
          <strong>Post a story back.</strong> When a book arrives through <Link href="/post">StoryGennie Post</Link>, the
          child can reply with a story of their own for the sender.
        </li>
        <li>
          <strong>Make a paper copy.</strong> Print the square PDF, staple or bind it, and let them decorate the cover.
        </li>
      </ol>

      <h2 id="by-age">🧒 Ideas by age</h2>
      <h3>Ages 2–3</h3>
      <p>
        Imagination starts with naming and pointing. Ask them to find themselves, their pet and their favourite colour
        in each picture. Make the sounds in the story together.
      </p>
      <h3>Ages 4–5</h3>
      <p>
        Pretend play is in full swing. Act the story out with soft toys. Ask “what if the elephant could fly?” and follow
        wherever they go.
      </p>
      <h3>Ages 6–7</h3>
      <p>
        They can invent plots now. Ask them to plan a sequel with a beginning, a problem and an ending, and help them turn
        it into the next book.
      </p>
      <h3>Ages 8–10</h3>
      <p>
        StoryGennie books for this age are 10 pages with longer text and pictures on alternate pages. Challenge them to
        illustrate the pages without pictures themselves, or to write a chapter that happens in between.
      </p>

      <Faq
        items={[
          [
            'Does AI make children less imaginative?',
            'Not if the child is involved. When a child chooses what the story is about, predicts what happens, and then draws, acts out or extends it, an AI storybook becomes a prompt for their own ideas rather than a replacement for them.',
          ],
          [
            'How can I use a storybook to build creativity?',
            'Let your child design the story with you, ask open questions while you read (what happens next, what would you do), and follow up with activities like drawing a missing page, acting it out or planning a sequel.',
          ],
          [
            'Can my child choose what the story is about?',
            'Yes. With StoryGennie you give the child’s name, age, what they love and where the story happens, and you can pick the picture style. Children enjoy making those choices themselves.',
          ],
          [
            'What age is best for these activities?',
            'Every age from 2 to 10 can join in. Toddlers point and name things, preschoolers act stories out, and children aged 6 to 10 can plan and even write sequels.',
          ],
        ]}
      />

      <h2>🚀 The bottom line</h2>
      <p>
        A story about your child is a great opening line. What they do with it is where imagination lives. Make one
        together, then put the crayons out. <Link href="/">Start with their name</Link> and see the first two pages free.
      </p>
    </>
  )
}
