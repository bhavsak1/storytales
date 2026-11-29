# Launch checklist (S13)

Work top to bottom. Tick a line only when you have seen it work in production.
Story branches merge in order S2 → S13 (S5 any time); each PR lists its own
production steps, and the migrations run with each merge.

## 1. Production keys (Vercel → storytales → Settings → Environment Variables)

Production **and** Preview, unless noted. Never put a server key in a `NEXT_PUBLIC_*` variable.

- [ ] `SUPABASE_SERVICE_ROLE_KEY` (server only)
- [ ] `ANTHROPIC_API_KEY`, `FAL_KEY` (live keys; check the provider's spend limit is set)
- [ ] `RESEND_API_KEY`, with a **verified sending domain** (storygennie.com). Then change the `from` address in code from `onboarding@resend.dev`
- [ ] `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` (live keys in Production, test keys in Preview)
- [ ] `RAZORPAY_WEBHOOK_SECRET`
- [ ] `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` (and **not** `INNGEST_DEV`)
- [ ] `PREVIEW_LINK_SECRET` (a long random string)
- [ ] `OWNER_ALERT_EMAIL` (failed books and site errors go here), `ADMIN_EMAILS` (who can open /admin)
- [ ] `NEXT_PUBLIC_GA_ID`
- [ ] `NEXT_PUBLIC_APP_URL=https://storygennie.com`
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_YOUTUBE_URL` (blank hides a channel)
- [ ] `AI_MODE` and `NEXT_PUBLIC_AI_MODE` are **not set** in Production (the app refuses to start if they are)
- [ ] Optional: `USD_TO_INR`, `GBP_TO_INR`, `EUR_TO_INR` for the cost report

## 2. Webhooks and jobs

- [ ] Razorpay Dashboard → Webhooks: `https://storygennie.com/api/razorpay/webhook`, events `payment.captured` and `order.paid`, secret = `RAZORPAY_WEBHOOK_SECRET`
- [ ] Inngest: app synced at `https://storygennie.com/api/inngest`; functions listed: book generation, child-photo cleanup (daily 3 AM IST), Post delivery
  - Keys come from the Inngest **Production** environment (Event Key and Signing Key), not a branch or dev environment.
  - In the Inngest Vercel integration, set the path to `/api/inngest`, the custom production domain to `storygennie.com`, and the deployment protection key to Vercel's "Protection Bypass for Automation" secret.
  - If the app still doesn't appear after a redeploy, register it by hand from PowerShell: `Invoke-RestMethod -Method Put -Uri "https://storygennie.com/api/inngest"`. It should say "Successfully registered".
- [ ] Razorpay international payments enabled (only when you set $/£/€ prices, S12)

## 3. Supabase (project `storytales` only)

- [ ] All migrations applied (Database → Migrations shows S2 to S13)
- [ ] Security advisors: no errors. Turn on leaked-password protection (Auth → Settings)
- [ ] Auth: anonymous sign-ins on; Google provider set up; email templates show `{{ .Token }}` (6-digit code); Site URL and redirect URLs are storygennie.com
- [ ] Storage: `storybooks`, `voices` and the photo bucket are private
- [ ] Prices: `storybook_digital` INR row set to the launch price (OI-01); `referral_discount` set (OI-04); $/£/€ rows left `coming_soon` until you sell abroad

## 4. Backups

- [ ] Supabase → Database → Backups: daily backups on (Pro plan). Note the retention days here: ____
- [ ] Point-in-time recovery: decide yes/no (cost)
- [ ] Try one restore into a **new, separate** project (never into `storytales`), then delete it
- [ ] The GitHub repo is the backup for code and migrations; nothing lives only in the dashboard

## 5. Monitoring

- [ ] /admin opens for you and shows the funnel, errors and orders
- [ ] Error alert: visit a page that throws (or ask Claude for a safe test route on a preview), check the email arrives at `OWNER_ALERT_EMAIL` and the error shows on /admin
- [ ] Vercel → Logs: `app_error` lines appear, with no names, emails or ids in them
- [ ] Google Analytics → Reports → Realtime: `start_preview`, `preview_ready`, `begin_checkout`, `purchase` arrive. Build a funnel exploration with those four steps (home `page_view` first)

## 6. A real ₹ test purchase (the S13 acceptance)

Use your own card or UPI, on your own child or a test name. Refund it afterwards from the Razorpay dashboard if you like.

- [ ] storygennie.com → fill in the sentence → add a photo (consent box) → preview paints
- [ ] Turn the page → sign in with email code → Pay
- [ ] The making screen moves through story, pictures, PDF; the "your book is ready" email arrives
- [ ] Read the book, download the PDF, open the family link on another phone
- [ ] Razorpay shows the payment **captured**; Supabase shows the order `ready`, `paid`
- [ ] /admin shows the order with revenue and cost; the funnel counts it
- [ ] GA Realtime shows the four funnel events for this visit
- [ ] 7 days later: the photo is gone from storage

## 7. Showcase shelf (4 to 6 real books)

Make them on production with real AI, then shelve them from /admin (each needs the parent's yes; use your own family where you can):

- [ ] A storybook in English
- [ ] A Hindi + English Heritage book (the "Hindi" showcase book; set the spine script to Hindi)
- [ ] A Helper book (for example potty training or the dark)
- [ ] A Gujarati or Tamil + English Heritage book
- [ ] Optional: a Post book (for example a birthday) and a US-English book (S12)
- [ ] The home shelf shows them and each opens in the reader without signing in

## 8. Before advertising

- [ ] Legal pages read and approved by you (privacy, terms, refunds; OI-02)
- [ ] Helper templates reviewed (and by an expert if you name one, OI-05)
- [ ] Heritage glossaries reviewed by a native speaker per language (OI-09)
- [ ] Sitemap submitted in Google Search Console (`/sitemap.xml`); robots.txt reads correctly
- [ ] Demo video recorded (script in `docs/launch/demo-video-script.md`)
