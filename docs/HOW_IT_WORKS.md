# How it works

A Next.js app (App Router, TypeScript) on Vercel, with a Neon Postgres database. No accounts and no passwords.

## The leave-by time

```
sun gone at this spot = official sunset - minutes the skyline takes
be there by           = sun gone - settle time (10 minutes, sometimes 20)
leave by              = be there by - walk - drive
```

- **Skyline** (`lib/horizon.ts`, `lib/terrain.ts`): ground heights from US Geological Survey data, along 51 directions out to 90 km, plus our guess at trees. From that we find the minute the sun drops behind it on that date. Surveyed once for each spot, then kept.
- **Corrections** (`lib/checks.ts`): each "Sun's gone" tap shifts that spot's times, most strongly for the same time of year. Taps more than 30 minutes off are ignored.
- **Walk and drive** (`lib/travel.ts`): walking is 4.5 km/h plus a minute per 10 m climbed, times the person's pace. Drives are typical times from open road data. No live traffic.
- **`plan.leave` and `plan.last`** (`lib/plan.ts`): `last` is the latest you could leave and still see the sun go. Between the two the app says "Leave now".

## How good the sky will be

`lib/forecast.ts` scores 0 to 100 from cloud layers, humidity, air and rain, and averages that with Sunsethue for the next three days. Later days are an early look from our score alone. Words: **Dud, Good, Great, Magic**, or Unlikely, Maybe, Promising further out. A spot loses up to 15 points if hills take the sun early.

Two ratings that must not be mixed up:

- **Dud to Magic** is one night's **sky**.
- **Five little suns** is the **place**.

## Which spots you see

- `lib/spots.ts`: the three original spots, always live.
- `lib/candidates.json`: researched spots waiting on `/review`. Approving copies one into the `approved_spots` table, and it's live within a minute.
- Spots people send in, approved the same way.
- Private spots: on that phone only (`mine-…`), or in a shared list (`list-…`) for its members.

`lib/allSpots.ts` puts these together, and `lib/areas.ts` keeps the ones within about 100 miles. `lib/picks.ts` chooses the three on the home screen: best close by, closest, biggest view.

## Screens

| Address | What |
| --- | --- |
| `/` | Next: the sky now, the top pick, two more |
| `/spots`, `/spot/[id]` | Every place, and one place |
| `/leave/[id]`, `/trail/[id]`, `/gone`, `/after/[id]` | Going, walking, "Sun's gone", "How was it?" |
| `/forecast`, `/forecast/[date]` | The week, and one day |
| `/plan/new`, `/p/[id]` | Plans with friends |
| `/lists`, `/l/[id]`, `/join/[token]`, `/friends` | Shared lists and friends |
| `/suggest`, `/spot/[id]/add` | Add a spot, a photo or a review |
| `/welcome`, `/setup`, `/install`, `/you` | First run, home area, Home Screen steps, settings |
| `/review` | Approving spots and photos. Needs the passcode |

Each has its page in `app/`. Shared pieces are in `components/`, the logic is in `lib/`, and `app/api/` is what the phone talks to.

## Alerts

`vercel.json` runs `/api/cron/alerts` every five minutes in the useful hours. It sends the everyday "leave soon" alert, plan messages (`lib/planAlerts.ts`), sunrise alerts at about 8 pm the evening before, and "How was it?" (`lib/afterAlerts.ts`). iPhones only allow alerts from the Home Screen app, which is why setup pushes that so hard.

## Data

Tables are made on first use by `ensureSchema()` in `lib/db.ts`. To add a column, add an `alter table … add column if not exists` line there. Never drop or rename one that's in use.

Privacy, which the code relies on:

- A person is a first name and a random key on their phone. Only a scrambled copy of the key is stored.
- Home areas are rounded to about a kilometre.
- "Just me" spots stay on the phone. A shared list's spots are readable only by its members, checked on every read.
- A trip is kept as a spot's id, without its location, for 14 days.

## Services it uses

Open-Meteo (weather and air), Sunsethue (sunset quality), Open Topo Data (elevation), OSRM and FOSSGIS (driving and walking), Nominatim (finding towns), Wikimedia Commons (photos). Apart from Sunsethue these are free public services, fine for a beta and not for a big launch. Go easy on them.

Keys live only in Vercel, for the live app: `DATABASE_URL` and `SUNSETHUE_API_KEY`. `CRON_SECRET` is optional. The alert signing keys are made by the app and kept in its database.

## Tests

`npm test` covers the sums: sun and skyline accuracy, pins, plans, corrections, stars and moon, trips, and the spot entries. They need no network and no database.
