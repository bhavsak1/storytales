# StoryGennie Relaunch: Stories Tracker

**Purpose:** the working backlog for the Nov 2026 relaunch. Read together with `relaunch-review.md`, `design.md`, `flavours.md` and `open-items-tracker.md`.

**Created:** 28 Nov 2026
**Last updated:** 28 Nov 2026

## How to use this file

- Story IDs are `S<n>`. Never reuse an ID. Split a story as `S<n>b`.
- **Status values:** `Todo`, `In progress`, `In review` (PR open, waiting for owner), `Done` (owner merged and accepted), `Blocked`, `Dropped`.
- Claude sets a story to `In review` when its PR is open, never `Done`. Only the owner marks `Done`.
- Add a line to the change log (part 4) when a story is added, split, moved or dropped, or an owner decision changes its scope.
- Stories are large on purpose: each is built end to end on one branch (code, migration, tests, preview deploy, demo note).

## Definition of done (every story)

1. Acceptance criteria pass. UI matches `docs/screens/` where a screen exists.
2. Unit and end-to-end tests green in CI (local Supabase, `AI_MODE=mock`).
3. Schema changes only as SQL migrations in `supabase/migrations`. No dashboard-only changes.
4. Supabase security advisors show no new ERROR findings after the migration.
5. Deployed to a Vercel preview from the PR branch.
6. Short demo note in the PR: what to click or run, what to expect.
7. Nothing merged to `main` without the owner. Owner personally reviews anything touching auth, RLS, storage policies, payments or webhooks.

---

## 1. Stories

### Epic 0: Foundation and safety (do first)

| ID | Story | Depends on | Size | Open items | Status |
|---|---|---|---|---|---|
| S1 | Local dev stack, test harness and CI | — | L | | Done |
| S2 | Lock down data, storage and APIs | S1 | L | | In review |
| S3 | Payment-safe book generation | S2 | XL | OI-03 | In review |
| S4 | Cost tracking and pricing config | S3 | M | OI-01 | In review |

### Epic 1: The v2 storefront

| ID | Story | Depends on | Size | Open items | Status |
|---|---|---|---|---|---|
| S5 | v2 design system and site shell | S1 | L | OI-02 | In review |
| S6 | Home: the sentence is the order form | S5 | L | | In review |
| S7 | Guest preview flow | S2, S6 | L | | In review |
| S8 | Checkout, reader and My books | S3, S7 | XL | OI-04 | In review |

### Epic 2: Flavours

| ID | Story | Depends on | Size | Open items | Status |
|---|---|---|---|---|---|
| S9 | Flavour framework + Helper books | S8 | L | OI-05, OI-06 | In review |
| S10 | StoryGennie Post | S9 | L | OI-07 | In review |
| S11 | Heritage edition | S9 | XL | OI-08, OI-09 | In review |
| S12 | International: currency, payments, regions | S11 | XL | OI-10, OI-11 | In review |

### Epic 3: Relaunch

| ID | Story | Depends on | Size | Open items | Status |
|---|---|---|---|---|---|
| S13 | Showcase, analytics and launch checklist | S8 (min) | M | | In review |

S5 can run alongside S2 to S4. An India relaunch is possible after S8 + S13; flavours follow.

---

## 2. Story details

### S1 · Local dev stack, test harness and CI — Done

**Goal:** every later story can be built and tested safely without touching production or spending AI credits.

**Delivered (PR #1):** local Supabase (`storygennie-local`, ports 55420–55429), baseline migration copied read-only from production, seed test user, `AI_MODE=mock` providers in `lib/providers`, `lib/config.ts`, Vitest unit tests, Playwright e2e of the paid-book path, GitHub Actions CI, README.

**Follow-ups found:** browser-sent confirmation email (S3); `/api/generate-pdf` fetches URLs without the SSRF guard (S2); public storage write policies and anon bucket management (S2).

### S2 · Lock down data, storage and APIs

**Goal:** close every P0 security hole from the review before any promotion.

**Scope**

- New migration (never edit the baseline): foreign keys stories→orders, illustrations→stories and orders, orders.user_id→auth.users; `NOT NULL` where needed; indexes on `user_id` and `order_id`.
- RLS on `orders`, `stories`, `illustrations`, `profiles` with owner-only policies; server writes use the service role (server only, never in client config).
- Revoke anon/authenticated `EXECUTE` on `handle_new_user` and `rls_auto_enable`; set `search_path` on `handle_new_user`.
- Storage: remove public INSERT/UPDATE policies on `storybooks` and the "allow all" policy on `storage.buckets`. Photos and avatars move to a private `child-photos` bucket with short signed URLs. PDFs readable only by their owner (signed URLs).
- One server auth helper (session from cookies) used by every API route. `userId` is never read from the request body.
- Generation routes run only for the signed-in user's own order with `payment_status = 'paid'`; free previews within limits.
- Rate limits (Postgres table): previews, photo checks and colourbook previews per user/IP per day.
- Delete `/api/test-story`, `/api/test-image`, `test_ssrf.js`, `test_injection.js` and their eslint ignore.
- `/api/generate-pdf`: every image URL goes through `validateExternalUrl`.
- Daily Inngest job deletes child photos older than 7 days.
- Remove `console.log` lines that print user IDs, photo URLs or child details.
- Turn on leaked-password protection in Supabase Auth.

**Acceptance**

- Supabase security advisor shows no ERROR-level findings.
- Tests prove: another user's order can't be read; generate fails without payment; the 4th preview in a day is refused; anon storage upload fails; a signed photo URL stops working after expiry.
- PR lists the exact steps to apply the migration to production and what to check after.

### S3 · Payment-safe book generation

**Goal:** a parent who pays always gets the book they previewed, even if they close the tab.

**Scope**

- Razorpay **webhook** (signature-verified, idempotent) marks the order paid; the browser no longer drives generation.
- Inngest function `book/generate`, steps: continue the story from the saved preview → illustrate remaining pages → build PDF → save → email (server-side). Each step retries on its own.
- Preview story and illustrations saved on the order and reused (pages 1–2 kept).
- Order status machine `draft → previewed → paid → generating → ready | failed`, timestamp per step.
- Live status for the parent (Realtime or polling), "safe to close", retry for `failed`.
- Generation failures alert the owner by email.

**Acceptance**

- e2e: pay, close the browser, the book still reaches `ready` and the email is sent (turns the S1 `test.fixme` into a real test).
- Paid pages 1–2 are identical to the preview.
- A duplicate webhook doesn't generate twice.

### S4 · Cost tracking and pricing config

**Goal:** know what each book costs before setting prices.

**Scope**

- Log per order: Claude tokens, image calls, model, estimated cost.
- `prices` table (product, flavour, currency) read by the site; no prices in code (replaces `lib/pricing.ts` constants).
- Admin page (owner only): orders, status, cost, revenue, margin.

**Acceptance:** every generated order shows a cost; changing a price in the table changes the site without a deploy.

### S5 · v2 design system and site shell

**Goal:** the v2 printed-book look as reusable code, plus the pages every site needs. See `design.md`.

**Scope**

- Design tokens in Tailwind; fonts self-hosted (Young Serif, Kalam, Atkinson Hyperlegible, Noto Sans Devanagari/Gujarati/Tamil) via `@fontsource`, replacing Geist and the Google Fonts CSS imports.
- Components: offset-shadow buttons, fill-in blank, word picker, envelope, stamp, postmark, book cover, spine shelf, page-corner unlock, stitch progress.
- Header (Post · Helpers · Heritage · My books · EN/हिंदी), footer, "the back pages" (Questions, Privacy, Refunds, Terms, Contact) with draft legal text.
- Real meta description, Open Graph images, `next/image`; WCAG AA contrast and keyboard checks.

**Acceptance:** a component preview page shows every component; Lighthouse accessibility ≥ 95; legal pages linked in the footer.

### S6 · Home: the sentence is the order form

**Goal:** build the v2 home (desktop and phone) from the mockups.

**Scope:** sentence form with live cover; word pickers for loves and places; age; EN/हिंदी toggle; showcase shelf (data-driven); Post band; Helpers and Heritage cards; draft saved in the browser and on the server; no login on this page.

**Acceptance:** matches the mockups at 390 px and 1280 px; a filled sentence carries into the preview flow; no invented numbers anywhere.

### S7 · Guest preview flow

**Goal:** a free preview with no sign-up.

**Scope:** Supabase anonymous sign-in for guests (linked to the real account at checkout); photo sheet with parent consent (stored with timestamp) and "skip, draw from words"; painting screen with real progress; preview with the page-corner unlock; "Email me the link" keeps the preview 24 hours; S2 rate limits applied.

**Acceptance:** a guest gets a 2-page preview end to end; consent recorded before any upload; the preview link expires after 24 hours.

### S8 · Checkout, reader and My books

**Goal:** everything after "turn the page".

**Scope:** "This book belongs to" checkout; Google or email OTP sign-in that keeps the guest draft; Razorpay; stitching screen with first-page gift note and "send to family" link; reader with page turns, read-aloud with word highlight (Web Speech API first), Hindi where available, PDF download; My books shelf with statuses (ready, painting, preview expiring) and a referral code (discount for both sides).

**Acceptance:** e2e from home to reading the finished book passes on phone and desktop; a referral code discounts both sides.

### S9 · Flavour framework + Helper books

**Goal:** one engine, many flavours; Helper books first. See `flavours.md`.

**Scope:** `flavour` (story, post, helper, heritage) and `topic` tables with prompt template, extra questions and book extras; 8 Helper topics with calm, no-shaming, no-medical-claim templates; family words / routine / worry questions; reward chart and "For grown-ups" pages in the PDF; Helper landing page and one SEO page per topic; templates editable in the DB.

**Acceptance:** each of the 8 topics generates a book whose text uses the family's words; the reward chart prints on A4 and US Letter.

### S10 · StoryGennie Post

**Goal:** a book for a moment, delivered on a chosen date and time.

**Scope:** occasion catalogue (birthday, Diwali, first day of school, new sibling, scared of the dark, Raksha Bandhan, moving home, other) as flavour topics; address form (to, age, from, loves); date and time picker with time zone (IST default); edit until sent; scheduled delivery via Inngest `sleepUntil` by email (Resend) behind a delivery-channel interface ready for WhatsApp; recipient page via private link token; optional voice note behind a feature flag.

**Acceptance:** a post scheduled 5 minutes ahead arrives on time; edits before then change what arrives; a cancelled post isn't sent.

### S11 · Heritage edition

**Goal:** bilingual books for families abroad.

**Scope:** bilingual pages (family-language script, transliteration, English); glossaries for Hindi, Gujarati, Tamil; parent edits any line before keeping it; PDF from HTML with Noto fonts (headless Chromium) so Indic scripts shape correctly; read-along TTS per language with word highlight and 0.75× speed; grandparent voice recording by link, line by line, TTS fallback.

**Acceptance:** conjuncts render correctly in all 3 scripts in the PDF; audio and highlight stay in sync; a grandparent can record from a phone link.

### S12 · International: currency, payments and regions

**Goal:** sell in USD, GBP and EUR with region-aware stories.

**Scope:** region and currency switcher; `/us` and `/uk` landing pages; Razorpay international for USD/GBP/EUR alongside Razorpay INR (owner, 29 Nov 2026: no Stripe yet); region packs (names, family words, places, festivals, spelling); 3–4 house illustration styles chosen by region; COPPA/GDPR consent and privacy text.

**Acceptance:** a US visitor sees USD, pays by card, and gets a US-English book in the region's default style.

### S13 · Showcase, analytics and launch checklist

**Goal:** be ready to advertise.

**Scope:** 4–6 showcase books (incl. Hindi, Helper, Heritage); funnel analytics (home → preview → unlock → paid) and error monitoring; sitemap, robots, structured data; 30-second demo video script; launch checklist (production keys, webhooks, backups, a real test purchase).

**Acceptance:** a real ₹ test purchase in production works end to end; the funnel shows in analytics.

---

## 3. Backlog (not planned yet)

| ID | Item | Source |
|---|---|---|
| BL-1 | Return-gift packs (one book per party guest) | Flavour shortlist |
| BL-2 | Drawing comes alive (child's drawing becomes the hero) | Flavour shortlist |
| BL-3 | Weekly bedtime chapters (subscription) | Flavour ideas |
| BL-4 | Family cast (siblings, grandparents, pets) — after character consistency | Flavour ideas |
| BL-5 | School and class edition | Flavour ideas |
| BL-6 | Printed hardcover via print-on-demand | Review |
| BL-7 | Idea A "Story deck" (picture cards, sequels, printable bedtime cards) | Ideas A and B canvas |

## 4. Change log

| Date | Change |
|---|---|
| 28 Nov 2026 | Tracker created from the Stories doc. 13 stories S1–S13, backlog BL-1 to BL-7 |
| 28 Nov 2026 | S1 Done (owner merged PR #1) |
| 28 Nov 2026 | Approved v2 screens exported to `docs/screens/` (22 screens) |
| 28 Nov 2026 | S3 scope: `/api/generate` removed (replaced by `/api/orders/<id>/retry`); in tests and local dev the job runs in-process (`INNGEST_INLINE=1`) because the Inngest dev server isn't in CI yet |
| 28 Nov 2026 | S2 scope: the browser-sent "book ready" email moved server-side now (it was an open email relay), `/api/send-email` removed; colouring-book verify/generate/PDF routes merged into the storybook ones. S3 still moves generation to the webhook + Inngest |
| 28 Nov 2026 | S5 In review. Fonts self-hosted via fontsource; v1 pages keep Google Fonts until S6–S8 replace them. Added AA-safe "strong" vermilion and green for small text. Policy pages are drafts pending OI-02 |
| 28 Nov 2026 | S6 In review. Post band, Helpers and Heritage cards show "soon" until S9–S11 (no "Send a story by Post" button yet). Shelf reads `lib/showcase.ts`, empty until S13 adds real books, so the heading reads "Their book goes on this shelf." "No sign-up to peek" and "gift it on WhatsApp" left out of the home copy until S7/S8 make them true. The CTA carries the sentence into today's /create page; S7 replaces that with the guest preview |
| 28 Nov 2026 | S7 In review. Consent is now required before any photo upload on every page, so the v1 /create and /create-colorbook pages gained a parent/guardian checkbox too. The preview's "turn the page" corner goes to today's /create checkout until S8 builds "This book belongs to". "Email me the link" sends a signed link (new env `PREVIEW_LINK_SECRET`). Painting progress is per page (writing, then page 1 of 2, 2 of 2), not a seconds countdown |
| 28 Nov 2026 | S8 In review. Referral (OI-04 lean): same discount both sides, amount in the `prices` table (`referral_discount`, seeded ₹10, owner to set). Sign-in at checkout uses a 6-digit email code (new Supabase email templates) or Google; the guest's preview is claimed by the account. My books moved to `/books` (`/orders` redirects). Read-aloud is English only: Hindi reading waits until books have Hindi text (S11). The making screen shows real steps (story, pictures, PDF), not per-page counts |
| 28 Nov 2026 | S9 In review. Topic prompt templates, questions and book extras are editable in the `topics` table; the safety rules (calm, never shaming, no medical claims, use the family's words) are fixed in code and always wrap the template. OI-05 lean: no expert is named anywhere until the owner has one (mockup's "Reviewed by [EXPERT NAME]" left out). OI-06 lean: no "7 stars unlocks a bonus chapter". Helper books use the storybook price for now (no separate Helper price row). The Helper home card and the header link now go to `/helpers`. A full Helper book is checked for the family's words and gets one retry if they are missing |
| 28 Nov 2026 | S10 In review. OI-07 lean: email only; a WhatsApp channel sits behind the same delivery interface with no provider yet. A post is a storybook order (flavour `post`) plus a `post_deliveries` row; occasions are `post` topics. The parent can edit to/from, note, email and time (or cancel) until it is sent; edits don't rewrite the book. The optional voice note is not built (feature flag item left for later). If the book isn't ready at the delivery time, it goes as soon as it is (checked every 5 minutes for an hour). Posts use the storybook price |
| 28 Nov 2026 | S11 In review. OI-08 lean: Hindi, Gujarati, Tamil. OI-09: no TTS provider chosen; read-along uses the device's own voices (hi-IN, gu-IN, ta-IN) or the grandparent's recording, so no TTS budget yet; glossaries and the prompt still need a native-speaker review per language. Heritage is priced and paid in ₹ via Razorpay until S12 adds $/£/€ and Stripe ("Price in $" and "Nani can buy it in ₹" left out). Parents can edit any line on the free preview and on the finished book (the PDF is bound again). New dependency `@sparticuz/chromium` for headless Chromium on Vercel |
| 29 Nov 2026 | S12 In review. Owner decision: Razorpay only (international payments for USD/GBP/EUR); Stripe comes later as its own change, so OI-10's Stripe lean is set aside. Regions: India, US, UK, Europe, from the switcher's cookie or the visitor's country (`proxy.ts`). A region's currency is used only once the owner sets a live price for it in `prices` (new USD/GBP/EUR rows start as coming soon), otherwise it is charged in ₹. An order keeps the currency it was previewed in. Friend's codes and credits stay ₹ only. OI-11 lean: light region packs (spelling, setting, family words, festivals, default art style); fuller packs after India is proven. 4 house styles (Soft Watercolour, Folk Bright, Modern Bold, Nordic Calm), parent picks on the photo sheet; India + Soft Watercolour keep the old prompts exactly. Photo consent is worded per law (DPDP, COPPA, UK GDPR, GDPR) and saved with the law. Google Analytics is not loaded for UK/EU visitors until a consent banner exists. Site copy stays one English; only books change spelling |
| 29 Nov 2026 | S13 In review. Showcase books can't be made in the cloud with mock AI, so S13 builds the shelf: the owner makes 4–6 real books on production and shelves each from /admin, ticking that the parent said yes (`showcase_books`); a shelved book is readable by anyone at /read/<id>, without the PDF or recorded voices. The shelf stays empty ("Their book goes on this shelf.") until then. Funnel: GA4 events `start_preview`, `preview_ready`, `begin_checkout`, `purchase` (no names, emails or ids), plus a database funnel on /admin. Error monitoring without a paid service: `instrumentation.ts` and `app/error.tsx` report scrubbed errors to `error_events` and the logs, shown on /admin, with at most one owner email per route per hour. Structured data: Organization/WebSite (all pages) and FAQPage (/questions); robots blocks the private flow pages. Launch checklist and 30-second video script in `docs/launch/`. The real ₹ production purchase (acceptance) is the owner's step 6 in the checklist |
| 30 Nov 2026 | S13 SEO follow-up (owner request): sitemap adds /questions and the back pages; summary-only blog posts are noindex and out of the sitemap until written; home page declares hreflang for /, /us, /uk (+ x-default); llms.txt and pricing.md rewritten for v2; /create permanently redirects to /start; /create-colorbook is noindex |
| 30 Nov 2026 | S13 AI-search follow-up (owner request): full articles for all blog posts (PR #11); FAQ sections with FAQPage data on /helpers, each Helper topic, /heritage and /post; new /about page (AboutPage data) linked from the back pages; Organization data gains description, address (Navi Mumbai) and contact point; robots names OAI-SearchBot, Claude-SearchBot, Claude-User and Applebot-Extended; the birthday blog post loses its invented statistics, quote and ₹299 claim; blog links go to / instead of /create. Bing Webmaster Tools and IndexNow are pending (owner sets up Bing later) |
