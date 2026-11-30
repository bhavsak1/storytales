import Link from 'next/link'
import { Faq, InlineCta, ShortAnswer, Toc } from './parts'

/** Full article: "Why Personalized Books Help Children Want to Read" */
export default function PersonalizedBooksReadingContent() {
  return (
    <>
      <ShortAnswer>
        <p>
          Children pay closer attention to things that are about them. A book where they are the hero, in a place they
          know, doing what they love, gives them a reason to pick it up, ask for it again and try reading it themselves.
        </p>
        <p>
          A personalised book will not teach reading on its own. It works best as one book on the shelf that a child
          feels belongs to them, read together at a level that suits their age.
        </p>
      </ShortAnswer>

      <Toc
        items={[
          ['why-it-works', 'Why a book about them is different'],
          ['by-age', 'What to expect at each age'],
          ['reluctant-readers', 'Using it with a reluctant reader'],
          ['habit', 'Turning one book into a reading habit'],
          ['what-it-will-not-do', 'What a personalised book will not do'],
          ['faq', 'Questions parents ask'],
        ]}
      />

      <p>
        Most parents have seen it. A child who wanders off during one story will sit perfectly still when they hear
        their own name in another. They point at the picture, look up, and check that you saw it too. That small moment
        is the whole case for personalised books, and it is worth understanding why it happens so you can use it well.
      </p>

      <h2 id="why-it-works">🪞 Why a book about them is different</h2>
      <h3>Their name catches their attention</h3>
      <p>
        A child’s own name is one of the first words they recognise, and it reliably pulls their attention. Psychologists
        have long described a “self-reference effect”: people tend to notice and remember information that relates to
        themselves. When the hero has your child’s name, every page carries a little of that pull.
      </p>
      <h3>Ownership makes them want it again</h3>
      <p>
        Repetition is how young children learn language. They ask for the same book night after night because they enjoy
        knowing what comes next. A book that is clearly <em>theirs</em> is an easy one to ask for again, and each
        re-reading is more practice with the same words.
      </p>
      <h3>Familiar details make the words easier</h3>
      <p>
        When the story is set somewhere they know and uses the words they use at home (Nani instead of Grandma, the
        school bus, their cat’s real name), a child has more to hold on to. Familiar context helps early readers guess
        and check words, which is a big part of learning to read.
      </p>
      <h3>Seeing themselves as the hero builds confidence</h3>
      <p>
        In a personalised story the child solves the problem. For a child who is unsure of themselves, it is a gentle way
        of saying “you can do brave and clever things”, and children often want to talk about it afterwards.
      </p>

      <h2 id="by-age">📚 What to expect at each age</h2>
      <p>
        A book only helps reading if it is pitched right. StoryGennie writes each book for one of four age bands, and the
        length and writing change with each.
      </p>
      <div className="bg-white rounded-2xl border-2 border-amber-100 p-6 my-6 overflow-x-auto" style={{ boxShadow: '0 4px 16px rgba(45,27,0,0.06)' }}>
        <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr className="border-b-2 border-amber-100">
              <th className="text-left py-2 pr-3 text-amber-900 font-bold">Age</th>
              <th className="text-left py-2 pr-3 text-amber-900 font-bold">The book</th>
              <th className="text-left py-2 text-amber-900 font-bold">How to read it</th>
            </tr>
          </thead>
          <tbody className="text-amber-800 align-top">
            <tr className="border-b border-amber-50">
              <td className="py-2 pr-3 font-bold">2–3</td>
              <td className="py-2 pr-3">6 short pages, a picture on every page, a few short sentences with sound words and repetition.</td>
              <td className="py-2">You read; they point, find themselves in the pictures and join in with the repeated lines.</td>
            </tr>
            <tr className="border-b border-amber-50">
              <td className="py-2 pr-3 font-bold">4–5</td>
              <td className="py-2 pr-3">6 pages, a picture on every page, simple sentences with one feeling or action at a time.</td>
              <td className="py-2">Pause before their name and let them say it. Ask what they think happens next.</td>
            </tr>
            <tr className="border-b border-amber-50">
              <td className="py-2 pr-3 font-bold">6–7</td>
              <td className="py-2 pr-3">8 pages with a picture on each, and a few more sentences per page.</td>
              <td className="py-2">Take turns: you read one page, they read the next. Their name is an easy word to start on.</td>
            </tr>
            <tr>
              <td className="py-2 pr-3 font-bold">8–10</td>
              <td className="py-2 pr-3">10 pages with longer text, and pictures on alternate pages, like a first chapter book.</td>
              <td className="py-2">Let them read it alone first, then talk about it. Pages without pictures show a line from the story to keep the rhythm.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Older children often enjoy being asked for their opinion. Let an eight-year-old choose the setting and the
        picture style themselves; a book they designed is one they will want to read.
      </p>

      <InlineCta href="/" label="Make a book for their age ✨" note="See the first 2 pages free before you decide." />

      <h2 id="reluctant-readers">🐢 Using it with a reluctant reader</h2>
      <p>
        Some children find reading hard work, or decide early that books are “not for them”. A personalised book can
        lower the stakes. A few things that help:
      </p>
      <ul>
        <li>
          <strong>Build it around a real passion.</strong> If they love cricket, make the story about cricket. If they
          love one particular train route, put that in. Interest does a lot of the work.
        </li>
        <li>
          <strong>Start them on the words they know.</strong> Their name, their friend’s name and their town are easy
          wins. Let them read those and you read the rest.
        </li>
        <li>
          <strong>Use the read-aloud.</strong> In the StoryGennie reader each word lights up as it is read aloud, so a
          child can follow along on their own and connect the sound to the written word.
        </li>
        <li>
          <strong>Print it.</strong> A paper book they can hold, carry around and show to a grandparent often gets read
          more than a file on a phone. The PDF is square and print-ready.
        </li>
        <li>
          <strong>Do not test them.</strong> Keep it a treat. If a page is a struggle, read it for them and move on.
        </li>
      </ul>

      <h2 id="habit">🔁 Turning one book into a reading habit</h2>
      <p>One special book is a good start. A habit comes from what happens around it:</p>
      <ol>
        <li>
          <strong>Give it a fixed time.</strong> The same few minutes each evening is easier to keep than “when we have
          time”.
        </li>
        <li>
          <strong>Mix it with other books.</strong> Read their book, then one from the library. The point is to make
          reading feel like something they do, not one special object.
        </li>
        <li>
          <strong>Make the next one together.</strong> When they ask for a new adventure, let them choose the place and
          the story. Planning it is a storytelling exercise in itself.
        </li>
        <li>
          <strong>Use stories for big moments.</strong> A new baby, the first day of school or being scared of the dark
          can all be easier to talk about through a story. That is what{' '}
          <Link href="/helpers">Helper books</Link> are for.
        </li>
        <li>
          <strong>Share it with family.</strong> Grandparents reading a book with the grandchild’s name in it, on a
          video call or in person, is a lovely ritual. For families living apart, a{' '}
          <Link href="/heritage">Heritage book</Link> puts every line in the family language and English.
        </li>
      </ol>

      <h2 id="what-it-will-not-do">⚖️ What a personalised book will not do</h2>
      <p>
        It would be easy to overstate this, so here is the honest version. A personalised book is a strong way to get a
        child interested in a story. It is not a reading programme, and it will not replace phonics at school, time with
        library books, or a grown-up reading aloud. If you are worried about your child’s reading, talk to their teacher.
      </p>
      <p>
        What it can do is make the first step easier: getting a child to want to open the book.
      </p>

      <Faq
        items={[
          [
            'Do personalised books really help children read?',
            'They help most with motivation. Children tend to pay more attention to a story about themselves and ask for it again, and re-reading is good practice. They work best alongside other books and a grown-up reading together, not as a reading programme.',
          ],
          [
            'What age is best for a personalised book?',
            'Any age from about 2 to 10. Toddlers enjoy finding themselves in the pictures, while children aged 6 to 10 can start reading their own name and then whole pages. StoryGennie writes each book for the child’s age band.',
          ],
          [
            'How long is a StoryGennie book?',
            'By default 6 pages for ages 2 to 5, 8 pages for ages 6 to 7 and 10 pages for ages 8 to 10, with longer text per page as children get older.',
          ],
          [
            'Can my child read it on their own?',
            'Yes. The online reader can read the book aloud and lights up each word as it goes, so a child can follow along by themselves. You can also print the PDF.',
          ],
          [
            'Is a photo needed?',
            'No. A photo is optional and only used to draw your child as a storybook character. Without one, the character is drawn from your description.',
          ],
        ]}
      />

      <h2>🌟 The bottom line</h2>
      <p>
        Children read more of what they care about, and few things matter more to a young child than themselves. A book
        where they are the hero is a simple, warm way to make reading feel like theirs.{' '}
        <Link href="/">Start with their name</Link> and see the first two pages free.
      </p>
    </>
  )
}
