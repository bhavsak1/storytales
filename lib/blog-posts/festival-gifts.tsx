import Link from 'next/link'
import { Faq, InlineCta, ShortAnswer, Steps, Toc } from './parts'

/** Full article: "The Best Personalized Gift for Indian Festivals: Diwali, Rakhi & More" */
export default function FestivalGiftsContent() {
  return (
    <>
      <ShortAnswer>
        <p>
          A personalised storybook makes a thoughtful festival gift because it is about the child and about the
          festival: they are the hero of a Diwali, Raksha Bandhan, Holi or Eid story set in a world they recognise. It
          needs no shipping, can be timed to arrive on the morning of the festival, and can be printed as a keepsake.
        </p>
        <p>
          With StoryGennie you can see the first two pages free, schedule the book to arrive by email on the day with{' '}
          <Link href="/post">StoryGennie Post</Link>, or make a bilingual{' '}
          <Link href="/heritage">Heritage</Link> book for grandparents and grandchildren who live far apart.
        </p>
      </ShortAnswer>

      <Toc
        items={[
          ['why-a-story', 'Why a story makes a good festival gift'],
          ['festival-ideas', 'Story ideas for each festival'],
          ['rakhi', 'A Raksha Bandhan gift for a brother or sister'],
          ['far-away', 'Gifting from far away'],
          ['how-to', 'How to make and send one in time'],
          ['faq', 'Questions parents ask'],
        ]}
      />

      <p>
        Festivals in India come with a lot of gifting: sweets, new clothes, toys, envelopes of money from relatives.
        Much of it is wonderful, and some of it is forgotten by the next week. A story where the child is the hero of the
        festival is different. It explains what the festival means in a way they can feel, it is something the family
        reads together, and it is still on the shelf next year.
      </p>

      <h2 id="why-a-story">🪔 Why a story makes a good festival gift</h2>
      <ul>
        <li>
          <strong>It is personal.</strong> Their name, their age, their interests and their family’s words (Nani, Dadi,
          Ba, Paati) are in the book.
        </li>
        <li>
          <strong>It passes on the festival.</strong> A child who lights the diya, ties the rakhi or flies the kite in a
          story understands the tradition from the inside.
        </li>
        <li>
          <strong>It arrives on time.</strong> No courier delays during festival season. A digital book can be sent in
          minutes or scheduled for a chosen date and time.
        </li>
        <li>
          <strong>It can become a keepsake.</strong> Every book comes as a square, print-ready PDF, so you can print it at
          home or at a local print shop and keep it with the festival decorations.
        </li>
        <li>
          <strong>It is gentle on the planet.</strong> No plastic packaging, no wrapping paper.
        </li>
      </ul>

      <h2 id="festival-ideas">🎉 Story ideas for each festival</h2>
      <p>
        Fill in “where the story happens” and “what they love” with ideas like these. Keep the tone celebratory and
        respectful; the festival is the setting, and your child is the one who brings joy to it.
      </p>

      <h3>Diwali</h3>
      <p>
        On Diwali night your child finds a tiny elephant holding a diya that will not light, and travels across the
        rooftops to find the spark. Or they help a lost firefly find its way home through a city full of lamps.
      </p>

      <h3>Raksha Bandhan</h3>
      <p>
        A story about a brother and sister (or cousins) who look out for each other on an adventure, ending with the
        rakhi. More on this below.
      </p>

      <h3>Holi</h3>
      <p>
        The colours have gone missing from the world, and your child sets out to bring back each one: yellow from the
        marigolds, green from the mango trees, pink from the sunset.
      </p>

      <h3>Eid</h3>
      <p>
        On the night before Eid, your child helps look for the new moon from the rooftop, then shares sweet sevaiyan with
        the whole street.
      </p>

      <h3>Pongal and Makar Sankranti</h3>
      <p>
        A harvest morning: helping the pot boil over for Pongal, or a kite that carries them over the fields on
        Sankranti.
      </p>

      <h3>Navratri and Durga Puja</h3>
      <p>
        A night of garba where your child’s steps light up the ground, or a pandal-hopping adventure through a city
        glowing with lights.
      </p>

      <h3>Ganesh Chaturthi</h3>
      <p>
        A friendly little Ganesha helps your child remove one small obstacle in their own life, like a tricky puzzle or a
        shy first hello.
      </p>

      <h3>Onam</h3>
      <p>
        Making the pookalam with flowers from every corner of the garden, and watching the boat race from the riverbank.
      </p>

      <h3>Children’s Day (14 November)</h3>
      <p>
        The one day that is all about them. Any adventure they choose, with them as the hero, is the perfect fit.
      </p>

      <h3>Christmas</h3>
      <p>
        A star-shaped cookie, a sleepy reindeer and a quiet winter night, or a Christmas market in Goa or Shillong.
      </p>

      <InlineCta href="/" label="Make their festival story ✨" note="See the first 2 pages free before you pay." />

      <h2 id="rakhi">🧵 A Raksha Bandhan gift for a brother or sister</h2>
      <p>
        Raksha Bandhan is about siblings promising to look after each other, which makes it a natural theme for a story.
        A few ways to make it work:
      </p>
      <ul>
        <li>
          <strong>Make the sibling the sidekick.</strong> Put the brother or sister’s name and what they love into the
          story, so the two of them solve the problem together.
        </li>
        <li>
          <strong>Older sibling for a younger one.</strong> A big sister can “give” a story to a little brother where she
          keeps him safe on an adventure. It is something they can read together.
        </li>
        <li>
          <strong>Cousins count.</strong> Many families celebrate with cousins. A story about a cousin gang works just as
          well.
        </li>
        <li>
          <strong>Add a note.</strong> When you gift a book, you can add a short message for the first page.
        </li>
      </ul>

      <h2 id="far-away">✈️ Gifting from far away</h2>
      <p>
        Festivals are when families feel distance most. If grandparents are in India and grandchildren are in London,
        New Jersey or Dubai (or the other way round), a story can bridge the gap.
      </p>
      <ul>
        <li>
          <strong>Heritage books are bilingual.</strong> Every line is in Hindi, Gujarati or Tamil and in English, with an
          English transliteration, so a grandparent and a grandchild can read the same page. A grandparent can even record
          each page in their own voice. See <Link href="/heritage">StoryGennie Heritage</Link>.
        </li>
        <li>
          <strong>Post it for the morning of the festival.</strong>{' '}
          <Link href="/post">StoryGennie Post</Link> lets you pick a moment, such as a birthday or Diwali, and choose the
          date, time and time zone it arrives. The child opens a private link and can “open it together” with family.
        </li>
        <li>
          <strong>Local spelling and settings.</strong> Books for families in the United States and the United Kingdom are
          written in American or British English. Festivals like Diwali and Eid fit naturally in all of them. See the{' '}
          <Link href="/us">US</Link> and <Link href="/uk">UK</Link> pages.
        </li>
      </ul>

      <h2 id="how-to">📬 How to make and send one in time</h2>
      <Steps
        steps={[
          {
            title: 'Fill in the sentence',
            body: 'Their name, age, what they love, and where the story happens. Put the festival in the setting, such as “a Diwali night on Nani’s rooftop”.',
          },
          {
            title: 'Add a photo, or not',
            body: 'A clear photo is turned into a storybook version of the child, which you see before the story is made. Without one, the character is drawn from your words. Only a parent or guardian should add a photo.',
          },
          {
            title: 'Choose girl, boy or neither',
            body: 'This sets the words in the story (she, he or they). It is optional.',
          },
          {
            title: 'Read the first two pages free',
            body: 'Check the story and the likeness. If you like it, unlock the whole book.',
          },
          {
            title: 'Send it, schedule it or print it',
            body: 'Share it by WhatsApp or email, schedule it with StoryGennie Post, or print the square PDF to give by hand.',
          },
        ]}
      />
      <p>
        Leave a little time before the festival so you can read the preview without a rush. Books for children aged 8 to
        10 are 10 pages, with longer text and pictures on alternate pages; books for younger children are shorter, with a
        picture on every page.
      </p>

      <Faq
        items={[
          [
            'What is a good personalised Diwali gift for a child?',
            'A storybook where the child is the hero of a Diwali adventure, with their name, interests and family in it. It can be shared digitally on the day, scheduled to arrive on Diwali morning, or printed as a keepsake.',
          ],
          [
            'Can I schedule a storybook to arrive on the festival day?',
            'Yes. StoryGennie Post lets you choose the moment and the date, time and time zone it arrives by email. You can edit it until it is sent.',
          ],
          [
            'Can grandparents abroad send a festival story?',
            'Yes. A Heritage book puts every line in Hindi, Gujarati or Tamil and in English, so grandparents and grandchildren can read it together, and a grandparent can record each page in their own voice.',
          ],
          [
            'Can I print the storybook?',
            'Yes. Every book comes as a square, print-ready PDF that you can print at home or at a local print shop.',
          ],
          [
            'Do I need a photo of the child?',
            'No. A photo is optional. Without one, the character is drawn from your description. If you add one, it is deleted within 7 days and never used to train AI.',
          ],
          [
            'Can I try it before paying?',
            'Yes. You can read the first two pages free, with words and pictures, before you decide.',
          ],
        ]}
      />

      <h2>🎁 The bottom line</h2>
      <p>
        The best festival gifts carry the festival forward. A story where your child lights the lamp, ties the rakhi or
        brings the colours back does exactly that, and it will still be there next year.{' '}
        <Link href="/">Start with their name</Link> and see the first two pages free.
      </p>
    </>
  )
}
