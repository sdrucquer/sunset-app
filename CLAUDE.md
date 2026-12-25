# Notes for Claude sessions working in this repo

Read this first, then the guide for the job:

- Adding places: `docs/ADDING_SPOTS.md`
- Changing anything, and pull requests: `CONTRIBUTING.md`
- How it works and where things live: `docs/HOW_IT_WORKS.md`
- What was decided and why: `docs/PLAN.md`. Update it when something is decided or added.

## Working together

- Two people work on this, Shanin and his dad, each with their own Claude. The other one may have changed things since you last looked, so pull `main` before starting.
- **Never push to `main`.** It is the live app. Work on a branch and open a pull request. Either of them can decide to merge; you don't merge unless one of them says so.
- One thing per branch. Don't undo or rewrite the other person's work to settle a conflict. Never force-push `main`.
- Neither of them is a programmer. Explain in plain words, and ask before anything that can't be undone.
- Say what you couldn't check. Never make up a spot's pin, hours, walk or direction: people follow these times onto trails in the dark.

## Ground rules

- **This repo is public.** Anything committed is public for good, even if it's deleted later.
- Plain, friendly wording in the app. The audience is people who want to get outside, not photographers.
- Never present a guess as real. Times come from map data and most spots haven't been checked on the ground, so every screen with times keeps the beta note (`components/TestNote.tsx`).
- The family's own house is a private test spot. Never add it to the public spot list, and never commit its address or coordinates. The same goes for friends' homes and any other private place, including in tests and examples.
- "Just me" spots stay on the person's phone. Their location goes to the database only when the person puts one in a shared list or a plan. Always check list membership before showing a list spot, and never log a private location.
- Home areas are stored rounded to about a kilometre. Do not store exact user locations.
- No secrets in the repo or in chat, including the review passcode. Vercel holds environment variables; the app generates its own push keys.
- Don't copy reviews or photos from Google, AllTrails or anywhere else. Free-licence photos only, with credit.
- Alerts must come from the server. A web app cannot schedule its own notifications or track location in the background.
- Dud, Good, Great and Magic rate one night's sky. The five little suns rate the place. Don't mix them.

## Stack

- Next.js (App Router) and TypeScript, deployed on Vercel from the `main` branch.
- Neon Postgres through the Vercel Marketplace (`DATABASE_URL`).
- Web push with the `web-push` package. iPhone only allows push from the Home Screen app.
- Fonts are bundled from `@fontsource-variable/*`. Do not use `next/font/google`, which needs network access at build time.
- Design: "paper-cut dusk". Flat colour bands, ridge silhouettes, sun on its path, deep plum ground, cream text, gold and ember accents. Tokens are in `app/globals.css`.

## Checks before opening a pull request

```bash
npm test
npm run build
```

The build type-checks. `npm test` also checks every entry in `lib/candidates.json`. Open each screen at phone width after visual changes.
