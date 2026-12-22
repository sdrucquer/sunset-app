# Notes for Claude sessions working in this repo

Read `docs/PLAN.md` first. It holds the goal, the decisions already made and the build order.

## Ground rules

- Plain, friendly wording in the app. The audience is people who want to get outside, not photographers.
- Never present placeholder numbers as real. While `lib/spots.ts` holds sample values, every screen keeps the test-build note (`components/TestNote.tsx`).
- The family's own house is a private test spot. Never add it to the public spot list, and never commit its address or coordinates.
- "Just me" spots stay on the person's phone. Their location goes to the database only when the person puts one in a shared list or a plan. Always check list membership before showing a list spot, and never log a private location.
- Home areas are stored rounded to about a kilometre. Do not store exact user locations.
- No secrets in the repo or in chat. Vercel holds environment variables; the app generates its own push keys.
- Alerts must come from the server. A web app cannot schedule its own notifications or track location in the background.

## Stack

- Next.js (App Router) and TypeScript, deployed on Vercel from the `main` branch.
- Neon Postgres through the Vercel Marketplace (`DATABASE_URL`).
- Web push with the `web-push` package. iPhone only allows push from the Home Screen app.
- Fonts are bundled from `@fontsource-variable/*`. Do not use `next/font/google`, which needs network access at build time.
- Design: "paper-cut dusk". Flat colour bands, ridge silhouettes, sun on its path, deep plum ground, cream text, gold and ember accents. Tokens are in `app/globals.css`.

## Checks before pushing

```bash
npm test
npm run build
```

The build type-checks. Open each screen at phone width after visual changes.
