# StoryGennie: Design (v2 "Story sentence")

Approved by the owner on 28 Nov 2026. The mockups are the source of truth for layout and copy.

**In this repo:** `docs/screens/` — one HTML file per screen, plus `docs/screens/index.html` listing them all. Open them in a browser; links between screens work. Match these when building a screen.

**Editable original (owner only, needs claude.ai login):** "StoryGennie Relaunch Mockups" canvas — https://claude.ai/artifact/Lz3BNTyecyh7uK2yaFoxSc (page "v2 Story sentence"). When the owner changes the canvas, the screens in `docs/screens/` must be re-exported in the same PR. The canvas page "v1 Classic" is for comparison only; don't build it.

## Principles

- Different from other personalised-book sites: no standard hero + 3 steps + testimonials template.
- Minimum text and widgets, but full information and full action on every screen.
- Must not look AI-generated: no gradient washes, no emoji, no stat counters, no left-border cards, no invented social proof.
- A printed picture-book feel: two-tone ink, slightly offset shadow on headlines, cut-paper shapes.
- No login until the parent unlocks the full book.

## Tokens

| Token | Value | Use |
|---|---|---|
| Paper | `#F4EDE1` | page background |
| Paper light | `#FFFDF8` | cards, envelopes, pages |
| Paper dark | `#EADFCB` | shelf, envelope flap |
| Ink | `#1E2A5A` | text, primary buttons, dark sections |
| Vermilion | `#E4572E` | fill-in blanks, accents, pay buttons |
| Turmeric | `#F2B134` | highlights, headline offset shadow |
| Green | `#2F7D6D` | Helpers, success |
| Plum | `#6B3E72` | Heritage |
| Wood | `#8A5A35` | bookshelf |
| Muted text | `#4C4636` / `#6A5A3C` | secondary text (AA on paper) |

Fonts: **Young Serif** (headings, book text), **Atkinson Hyperlegible** (UI and body), **Kalam** (handwritten notes; Devanagari-capable), **Noto Sans Devanagari / Gujarati / Tamil** (Heritage). Self-host via `@fontsource`.

Buttons: 4px radius, offset shadow `5px 5px 0` in vermilion (on ink) or ink (on vermilion). Touch targets ≥ 44px.

## Screens (file names in `docs/screens/`, `.html`)

**Main flow:** V2Home (desktop, sentence form, live cover, Post band, Helpers/Heritage cards, spine shelf) · V2Phone · V2Photo (photo + parent consent) · V2Painting (preview being painted) · V2Preview (peel the corner to unlock) · V2Checkout ("This book belongs to") · V2Making (stitching, safe to close, gift note).

**After the sale:** V2Reader (reader + read-aloud) · V2Books (My books shelf, statuses, referral) · V2Back (questions, privacy, refunds, terms, contact).

**StoryGennie Post:** V2Post (pick the moment) · V2PostAddress (address + date/time) · V2PostEnvelope (preview in the envelope, seal + pay) · V2PostOpen (what the family receives).

**Helper books:** HelpHome · HelpAsk (family words, routine, worry) · HelpPreview · HelpChart (reward chart + grown-ups page).

**Heritage edition:** HerHome (USD, language tiles) · HerAsk (two homes, grandparent word, page mode) · HerReader (bilingual page, read-along) · HerVoice (grandparent records).

Placeholders in the mockups (`[₹ PRICE]`, `[EXPERT NAME]`, illustrations, sample Hindi lines) must not ship as-is: see `open-items-tracker.md`.
