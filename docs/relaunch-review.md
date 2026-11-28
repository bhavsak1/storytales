# StoryGennie: Relaunch review (26 Nov 2026)

Summary of the review of storygennie.com and this repo. Full write-up: "StoryGennie — Review & Relaunch Plan" — https://claude.ai/artifact/66fnRJhcmQoy5e3mQJdprk

## P0 findings (fix before any promotion)

| Finding | Fixed in |
|---|---|
| `/api/generate` and `/api/generate-learning-book` had no auth or payment check and took `userId` from the body | S2 |
| Public test routes `/api/test-story`, `/api/test-image` call paid APIs | S2 |
| Previews, photo checks and colourbook previews unauthenticated and unlimited | S2 |
| RLS off on all public tables (confirmed live 28 Nov 2026); anon could read/modify every row | S2 |
| Storage: public upload/update on `storybooks`, anon "allow all" on `storage.buckets`, child photos public | S2 |
| `/api/generate-pdf` fetches arbitrary URLs from the request body | S2 |
| Paid book regenerated from scratch, so it doesn't match the preview | S3 |
| Browser-driven generation: closing the tab after paying can lose the book; email sent from the browser | S3 |
| Fabricated social proof ("2,400+ families"), unbacked "100% guarantee" | S5/S6 (new site) |
| No Privacy, Terms, Refund, Contact pages; meta description from create-next-app | S5 |
| Unknown cost per book vs ₹50 price | S4 |

## Conversion levers (approved)

No login until unlock; real sample books and a demo video; preview as the emotional peak; one main CTA; test a higher price; honest coming-soon with working notify-me; gift flow; WhatsApp share and referral; Indian-language stories; read-aloud.

## Code health

`app/create/page.tsx` (1,423 lines) to be split into step components when S6–S8 replace it; remove unused legacy submit path; keep model name in `lib/config.ts`; `puppeteer` stays for S11 HTML-to-PDF.
