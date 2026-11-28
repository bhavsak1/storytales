# StoryGennie

Personalised AI storybooks for kids — [storygennie.com](https://storygennie.com).
Next.js 16 · Supabase · Claude · fal.ai · Razorpay · Resend · Inngest · Vercel.

## Run it locally (no real keys, no AI cost)

Needs Node 22 and Docker running.

```bash
npm ci
npm run local      # starts local Supabase, writes .env.local, starts the app
```

Open http://localhost:3000. Test login: **parent@test.local / test-password-123**
(or use the email magic link and open it from the local inbox at http://127.0.0.1:55424).

Local Supabase runs as project `storygennie-local` on ports **55420–55429**, so it
won't clash with other local Supabase projects (which default to 54321+).
Studio: http://127.0.0.1:55423.

### Mock mode

`AI_MODE=mock` (set by `npm run env:local`) swaps Claude, fal.ai, Resend and
Razorpay for free local fakes in `lib/providers`:

- Stories are built from the real prompts, so the real parsing code runs.
- Illustrations are placeholder images from `public/mock/`.
- Emails go to an in-memory outbox: `GET /api/dev/outbox`.
- Razorpay checkout "pays" instantly with a correctly signed test signature.
- Background jobs (`book/generate`) run in the app process (`INNGEST_INLINE=1`)
  so no Inngest dev server is needed. On Vercel they run in Inngest Cloud.

Mock mode refuses to start on Vercel production. To call real services locally,
remove `AI_MODE`/`NEXT_PUBLIC_AI_MODE` from `.env.local` and add real keys
(see `.env.example`).

## Tests

```bash
npm run lint && npm run typecheck
npm test            # unit tests (Vitest)
npm run test:e2e    # end-to-end (Playwright) — needs `npm run local` stack
```

CI runs all of these on every pull request, with a fresh local Supabase.

## Database

Migrations live in `supabase/migrations`. The first one is a baseline copy of
production; changes go in new migration files and are applied to production
only after review.

```bash
npm run db:reset    # rebuild local DB from migrations + supabase/seed.sql
npx supabase migration new <name>
```
