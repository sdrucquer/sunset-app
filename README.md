# Sunset app

Tells you when to leave to catch a good sunset (or sunrise) nearby. Live at **https://sunset-app-nu.vercel.app**. It's a web app: open it on a phone and add it to the Home Screen.

It puts four things into one "leave by" time: how good the sky should be, when the sun really disappears at that exact spot (hills and trees hide it early), the walk and the drive.

"Sunset" is a working title.

## Start here

| You want to | Read |
| --- | --- |
| Add a new place, near home or in a new state | [docs/ADDING_SPOTS.md](docs/ADDING_SPOTS.md) |
| Change something and get it live | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Understand how it all works | [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) |
| See what was decided and why | [docs/PLAN.md](docs/PLAN.md) |

**If you are Claude, or another AI assistant, helping someone with this repo:** read [CLAUDE.md](CLAUDE.md) first. It has the rules that must not be broken.

## Run it on a computer

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # quick checks of the sums
npm run build      # the same build the live site uses
```

No keys or accounts are needed. Without a database the app still runs, but shows only the three spots in `lib/spots.ts`, and nothing that saves will work (ratings, photos, plans, lists, alerts, the review page).
