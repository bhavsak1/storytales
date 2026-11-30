// ── Blog post data — single source of truth for blog listing + individual pages ──

export interface BlogPost {
  slug: string
  title: string
  excerpt: string
  date: string            // ISO date string for sorting
  dateFormatted: string   // Human-readable date
  updated?: string        // ISO date of the last real content change (dateModified)
  readTime: string
  thumbnail: string
  category: string
  featured: boolean
  tags: string[]

  // ── SEO fields — rendered in <head> by each blog page ──
  metaTitle: string
  metaDescription: string

  // ── CTA config ──
  ctaLink: string         // Where the in-article CTA button points
  ctaLabel: string        // CTA button text
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'best-birthday-return-gift-idea-personalized-ai-storybooks',
    title: 'The Best Birthday Return Gift Idea for Kids in India: Why Personalized AI Storybooks are Winning in 2026',
    excerpt: 'Forget plastic toys and candy bags. Parents across India are switching to personalized AI storybooks as the most meaningful birthday return gift — and kids absolutely love them. Starting at just ₹50.',
    date: '2026-04-22',
    dateFormatted: 'April 22, 2026',
    readTime: '8-min read',
    thumbnail: '/blog/hero-gifting.png',
    category: 'Gifting Ideas',
    featured: true,
    tags: ['birthday', 'return gifts', 'personalized', 'kids', 'India', '₹50'],

    // SEO
    metaTitle: 'Best Birthday Return Gift for Kids in India — Personalized AI Storybooks | StoryGennie',
    metaDescription: 'Discover why personalized AI storybooks are the #1 unique birthday return gift for kids in India. Move beyond plastic toys — create a keepsake starting at ₹50.',

    // CTA
    ctaLink: '/create',
    ctaLabel: 'Create Their Story for ₹50 ✨',
  },
  {
    slug: 'how-ai-is-revolutionizing-childrens-storytelling',
    title: 'How AI is Revolutionizing Children\'s Storytelling in India',
    excerpt: 'What AI actually changes about children\'s books, how a personalized AI storybook is made step by step, why it matters for Indian families, and a checklist for choosing a safe one.',
    date: '2026-04-18',
    dateFormatted: 'April 18, 2026',
    updated: '2026-11-30',
    readTime: '7-min read',
    thumbnail: '/blog/thumb-ai-stories.png',
    category: 'Technology',
    featured: false,
    tags: ['AI', 'storytelling', 'technology', 'innovation'],

    metaTitle: 'How AI is Revolutionizing Children\'s Storytelling in India | StoryGennie',
    metaDescription: 'How AI storybooks are made, what they can and cannot do, why they matter for Indian families, and a parent\'s checklist for choosing a safe, private one.',

    ctaLink: '/create',
    ctaLabel: 'Create a Story ✨',
  },
  {
    slug: 'why-personalized-books-boost-kids-reading-habits',
    title: 'Why Personalized Books Help Your Child Want to Read',
    excerpt: 'Children pay closer attention to stories about themselves. Here is why personalized books work, what to expect at each age from 2 to 10, and how to turn one book into a reading habit.',
    date: '2026-04-14',
    dateFormatted: 'April 14, 2026',
    updated: '2026-11-30',
    readTime: '6-min read',
    thumbnail: '/blog/thumb-personalized.png',
    category: 'Parenting',
    featured: false,
    tags: ['reading', 'parenting', 'education', 'personalized'],

    metaTitle: 'Why Personalized Books Help Kids Want to Read | StoryGennie',
    metaDescription: 'Why children pay more attention to books where they are the hero, what to expect at each age, tips for reluctant readers, and how to build a reading habit.',

    ctaLink: '/create',
    ctaLabel: 'Create Their Story ✨',
  },
  {
    slug: 'bedtime-stories-that-make-kids-the-hero',
    title: 'Bedtime Stories That Make Your Kids the Hero — Every Night',
    excerpt: 'A simple recipe for a calm bedtime story with your child as the hero, twelve ideas to try tonight, and how to turn the best one into an illustrated book.',
    date: '2026-04-10',
    dateFormatted: 'April 10, 2026',
    updated: '2026-11-30',
    readTime: '6-min read',
    thumbnail: '/blog/thumb-bedtime.png',
    category: 'Parenting',
    featured: false,
    tags: ['bedtime', 'stories', 'kids', 'imagination'],

    metaTitle: 'Bedtime Stories That Make Your Kids the Hero — Every Night | StoryGennie',
    metaDescription: 'How to tell a calm bedtime story with your child as the hero: a simple recipe, twelve story ideas, routine tips, and how to make it into a picture book.',

    ctaLink: '/create',
    ctaLabel: 'Create a Bedtime Story ✨',
  },
  {
    slug: 'spark-your-childs-imagination-with-ai-storybooks',
    title: 'Spark Your Child\'s Imagination with AI-Powered Storybooks',
    excerpt: 'An AI storybook sparks imagination when your child helps shape it and plays with it afterwards. Questions to ask, ten activities, and ideas for every age from 2 to 10.',
    date: '2026-04-06',
    dateFormatted: 'April 6, 2026',
    updated: '2026-11-30',
    readTime: '5-min read',
    thumbnail: '/blog/thumb-imagination.png',
    category: 'Education',
    featured: false,
    tags: ['imagination', 'creativity', 'AI', 'learning'],

    metaTitle: 'Spark Your Child\'s Imagination with AI Storybooks | StoryGennie',
    metaDescription: 'Use a personalized AI storybook to build creativity: let your child design it, ask open questions, and try ten activities, with ideas for ages 2 to 10.',

    ctaLink: '/create',
    ctaLabel: 'Spark Their Imagination ✨',
  },
  {
    slug: 'best-personalized-gifts-for-indian-festivals-diwali-rakhi',
    title: 'The Best Personalized Gift for Indian Festivals: Diwali, Rakhi & More',
    excerpt: 'Story ideas for Diwali, Raksha Bandhan, Holi, Eid, Pongal, Onam and more, how to schedule a book to arrive on the festival morning, and bilingual gifts for grandparents abroad.',
    date: '2026-04-02',
    dateFormatted: 'April 2, 2026',
    updated: '2026-11-30',
    readTime: '7-min read',
    thumbnail: '/blog/thumb-festivals.png',
    category: 'Gifting Ideas',
    featured: false,
    tags: ['festivals', 'Diwali', 'Rakhi', 'gifts', 'India'],

    metaTitle: 'Best Personalized Gift for Indian Festivals — Diwali, Rakhi & More | StoryGennie',
    metaDescription: 'Personalized storybook gift ideas for Diwali, Raksha Bandhan, Holi, Eid and more: story ideas per festival, scheduled delivery, and bilingual books for grandparents.',

    ctaLink: '/create',
    ctaLabel: 'Create a Festival Gift ✨',
  },
]

export function getFeaturedPost(): BlogPost | undefined {
  return BLOG_POSTS.find(p => p.featured)
}

export function getNonFeaturedPosts(): BlogPost[] {
  return BLOG_POSTS.filter(p => !p.featured)
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find(p => p.slug === slug)
}
