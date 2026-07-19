# Know Your Records — WC 2026 Final ⚽

A motion-first web app for the **2026 World Cup Final (Spain 🇪🇸 vs Argentina 🇦🇷)**.

Call the final scoreline and pick the goal scorers. The app deterministically
checks which real records that result would break, then plays a cinematic,
broadcast-style GSAP reveal for each one — counter roll-ups, an SVG "record
shatter", and staggered text — narrated by a punchy AI commentary line.

## Stack

- **Next.js 14** (App Router) + **TypeScript**
- **GSAP** for all motion
- Deploy target: **Vercel**

## Run locally

```bash
npm install
cp .env.example .env.local   # optional — the app works fully without keys
npm run dev                  # http://localhost:3000
```

Build for production:

```bash
npm run build && npm start
```

## How it works

| Layer | File |
| --- | --- |
| Prediction input (steppers + scorer pickers) | [`app/page.tsx`](app/page.tsx), [`components/Stepper.tsx`](components/Stepper.tsx), [`components/ScorerPicker.tsx`](components/ScorerPicker.tsx) |
| Records dataset (~10 rules) | [`data/records.json`](data/records.json) |
| **Deterministic** rules engine | [`lib/rules.ts`](lib/rules.ts), [`lib/types.ts`](lib/types.ts) |
| GSAP reveal sequence | [`components/RecordReveal.tsx`](components/RecordReveal.tsx) |
| AI narration proxy | [`app/api/narrate/route.ts`](app/api/narrate/route.ts) |
| Real-score comparison | [`app/api/score/route.ts`](app/api/score/route.ts) |

### Record matching is deterministic — never an LLM guess

Each record in `records.json` carries a serializable `condition` — a small,
typed rule DSL (`playerGoals`, `teamScore`, `totalGoals`, `margin`, `winner`,
`draw`, `anyScorer`, plus `and` / `or` / `not`). The engine in `lib/rules.ts`
evaluates these in pure code. The LLM is used **only** to phrase a broadcast
sentence for an already-matched record.

## Environment variables

Both keys are **server-side only** (used inside `/app/api` routes) and are
never exposed to the browser. See [`.env.example`](.env.example).

- `OPENROUTER_API_KEY` — OpenRouter (OpenAI-compatible), calling the DeepSeek V3 model (`deepseek/deepseek-chat`) for `/api/narrate`.
- `FOOTBALL_API_KEY` — [football-data.org](https://www.football-data.org) for `/api/score`.
- `FOOTBALL_MATCH_ID` — (optional) the match id for the final, once known.

Everything degrades gracefully: with no keys, narration falls back to
hand-written broadcast lines and the real-score panel shows an explanatory note.

> **Never commit real keys.** `.env.local` is gitignored.
