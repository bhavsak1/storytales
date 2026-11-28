// Site-wide facts used in metadata, the footer and the back pages.
// Contact details come from env so placeholders never ship (OI-02).
export const site = {
  name: 'StoryGennie',
  url: process.env.NEXT_PUBLIC_APP_URL || 'https://storygennie.com',
  description:
    'A personalised picture book where your child is the hero. Fill in their name, age and what they love; peek at the first pages free, then keep the whole book as a PDF.',
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || '',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '',
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || '',
  youtube: process.env.NEXT_PUBLIC_YOUTUBE_URL || '',
  place: 'Navi Mumbai, Maharashtra',
}
