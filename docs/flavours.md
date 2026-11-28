# StoryGennie: Flavours and regions

Owner-approved direction (28 Nov 2026). Full write-up: "StoryGennie Flavours: Helper Books, Heritage & Regions" — https://claude.ai/artifact/KwhYAa5JrpJ15PG9ryyoC5

All flavours reuse one engine (story prompt → illustrations → book → delivery). A flavour changes the **prompt template**, the **questions asked**, the **extras in the book**, and the **landing page and price**.

## Story (main)
The v2 sentence: name, age, loves, place. Free 2-page preview, unlock the rest.

## StoryGennie Post (S10)
A book for a moment, delivered like a post on a chosen date and time.
- Occasions: birthday, Diwali, first day of school, new baby sibling, scared of the dark, Raksha Bandhan, moving home, something else.
- Address it: to, age, from, loves; photo goes in the stamp; postmark shows date and time (IST default, editable until sent).
- Recipient gets a private link: envelope, optional voice note, "Open it together", "Post a story back".
- Email first; WhatsApp later (OI-07).

## Helper books (S9)
A story where the child solves a real challenge; bought by parents.
- Topics: potty training (2–4), brushing teeth (2–5), scared of the dark (3–7), new baby sibling (2–6), first day of school (3–6), doctor or dentist (3–7), sharing and turns (3–6), moving home (3–8). Later only with expert review: big feelings, screen time, separation, loss.
- Extra questions: the family's words ("susu", comfort toy), the real routine, the specific worry.
- Extras: printable reward chart; "For grown-ups" page (general guidance, not medical advice).
- Rules: calm, encouraging, never shaming or scary; step-by-step; ends in success; no efficacy claims ("helps you talk about it", not "solves it"). Templates reviewed by an expert before launch (OI-05).

## Heritage edition (S11)
Bilingual books for Indian families abroad, and grandparents gifting from India.
- Page: family-language script + English transliteration + English translation; modes Both / language only / English only.
- Languages first: Hindi, Gujarati, Tamil (OI-08). Then Marathi, Telugu, Punjabi, Bengali, Malayalam, Kannada by demand.
- Personal: what the child calls each grandparent (Nani, Dadi, Ba, Ammamma, Paati…), where the family is from and where the child lives now.
- Read-along in the family language is essential; grandparent voice recording by link.
- Technical: jsPDF can't shape Indic scripts → HTML-to-PDF with Noto fonts. Native-speaker review of templates and glossary; parent can edit any line.
- Priced in USD/GBP.

## Regions (S12)
A region is a pack the engine reads: names and family words, places and settings, festivals, spelling (Indian/US/UK English), illustration style, currency, privacy law (DPDP / COPPA / GDPR).
- 3–4 house illustration styles (e.g. Folk Bright, Modern Bold, Soft Watercolour, Nordic Calm); the region picks the default, the parent can change it. Never prompt in the style of a named living illustrator or brand.
- Order of entry: Heritage for families abroad → Helper books in US/UK English → full region packs once those have paying customers.
