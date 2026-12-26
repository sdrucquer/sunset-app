# Plan and decisions

A running record, oldest first, so early sections describe early plans. For how things work today see [HOW_IT_WORKS.md](HOW_IT_WORKS.md).

## The idea

An alert about 30 minutes before you would need to leave to catch a good sunset nearby. It offers up to three spots, each with a drive time, a walk time, a leave-by time and a good / better / best rating. The goal is to get people outside to see something worth seeing, and to make that easy.

What makes it different from other sunset apps: it combines the forecast, the time the sun really disappears at that spot (ridges and trees hide it early), the drive and the walk into one "leave by" time.

## Decisions so far

- Web app first, added to the Home Screen, with push alerts and share links. Native apps later.
- Code on GitHub, hosting on Vercel (Pro plan).
- Test area: within about an hour of Pottstown, PA. First spots: Welkinweir, Monocacy Hill, Neversink Mountain, plus one private family spot that is never listed publicly.
- Three picks per night: the closest, the best under 30 minutes, and one more. Short drives (under 15 to 20 minutes) are preferred.
- Alerts are a user setting. Default: average or better only. Sunrise alerts are off unless switched on.
- Alerts are based on a saved home area. This is a known limitation, to be improved later. Road trips are a future feature.
- Share links only at first. No accounts.
- A spot is listed only if it can really be reached at sunset. Spots that are officially open rank ahead.
- Reminder to bring a light when the walk is over 10 minutes.
- Spots are found automatically from public terrain and trail data, then reviewed by a person at first.
- The "sun hidden early" time is computed from terrain first, then corrected by people's reports.
- Photos: seeded by the builders, then user uploads.

## Build order

1. **Working shell (done):** the seven screens as an installable app, real sunset times, alert sign-up with a test alert, ratings saved.
2. **Real numbers for the first spots:** pins, measured walk times, live drive times from the home area, and the computed skyline so "the sun meets the ridge" is real. Check against what is seen on the ground.
3. **Forecast and nightly alerts:** pull the forecast each afternoon, score it, send the alert at the right minute. Log each forecast next to the rating people give that evening.
4. **Tune and widen:** adjust the scoring from the ratings, add auto-found spots, trail maps, photos, invite links with names.

## Built since

- Three tabs: Spots, Next (opens first), You. Next shows the soonest sunset or sunrise that can still be reached, and rolls over once it is too late to leave for every spot. The Sunrise / Sunset choice is remembered on the phone.
- A week forecast (`/forecast`) and a day view (`/forecast/[date]`). Up to three days out gets a full rating (our score averaged with Sunsethue). Later days are an "early look" from our score alone.
- Each spot has its own rating: the sky over it, less up to 15 points when hills take the sun early.
- Land around each spot is surveyed once from USGS 10 m data and kept in `lib/terrain.json`. If a pin moves, open `/api/terrain?spot=ID&side=west` and `side=east`, then copy the results in. Drive times are kept in the database per rounded home area.
- Photos and reviews on each spot. Posts show right away; one report hides a post (it stays in the database).
- Sharing: the app itself (`/share`) or an invite to a spot, with an editable message and a picture.
- Sunrise alerts are opt-in and go out around 8 pm the evening before.
- Free public services in use: Open-Meteo (weather, air quality), Open Topo Data (elevation), OSRM demo router (driving), FOSSGIS foot router, Nominatim. Fine for a beta; need paid or self-hosted replacements before a public launch.
- Private spots ("Just me" when adding a spot): the list lives on the person's phone (cookie plus browser copy). The server works out times and forgets the location. The kept hills carry no coordinates. "Send to family" makes a link; the person gets their own copy, which can't be taken back.
- Review page (`/review`, linked from You): first visitor sets the passcode. Shows spots people sent in and the screened candidates in `lib/candidates.json`. Approved spots go live without a deploy (`approved_spots` table). Delete the "review" row in `app_config` to reset the passcode.
- Reviews from Google or AllTrails are never copied in. Spots link out to them.
- Still not built: tree height data, trail maps, a spots map.

## Plans, shared lists and friends (built 22 Dec 2026)

- **No passwords.** A person is a first name plus a random key in an httpOnly cookie (`me`); only the key's hash is stored (`person_keys`). A one-time 8-character code, good for ten minutes, makes another phone the same person and merges what it had joined.
- **Plan** (`/p/[id]`, made at `/plan/new`): spot, day, note, who's in. Anyone with the link can open it and answer without the app. Each person sees their own leave time; nobody sees anyone else's home area. The owner can change it or call it off.
- **Shared list** (`/l/[id]`, joined at `/join/[invite]`): private spots stored on the server, readable only by members. Removing someone also changes the invite link.
- **Photos of private spots:** a "Just me" spot's photos stay on the phone (IndexedDB, `lib/photoPhone.ts`) and move into the list if the spot is shared. A list spot's photos and reviews are in `spot_posts`, checked against list membership on every read, and deleted with the spot. Plan guests never see them.
- **Friends:** worked out from being in on the same plan or in the same list. No username search. Removing hides both ways.
- **Private spot in a plan:** its location is copied into the plan and wiped the day after next.
- **Alerts** (`lib/planAlerts.ts`, same five-minute cron): asked, answered, changed, called off, sky better or worse (once a day at most, 3 points past the line), and 30 minutes before that person's own leave time. A phone with a plan tonight skips the everyday alert.

Decided against: messages and group chats in the app. Everything stays free for now. If anything is ever paid, it would be shared lists, paid by the owner only.

## Needed from the person who knows the spots

- A dropped pin for where to park and where to stand at each spot.
- Walking time from the car to the view at each.
- How many minutes before the official sunset the sun disappears at each spot, with the date it was noticed.
- Five to ten sunset photos, labelled by spot.
- Each evening once the app is live: a rating, and the time the sun actually disappeared.

## Data sources chosen in the research

- Sunset quality: Sunsethue API and Open-Meteo cloud layers (low, mid, high), with air quality as a later input.
- Sun position and skyline: sun path from standard solar maths; skyline from elevation data (USGS 3DEP, AWS Terrain Tiles), with tree height from canopy data. Trees matter as much as ridges.
- Spots and trails: OpenStreetMap viewpoints and paths, public-land boundaries, state park trail data.
- Drive times: a routing API, with navigation handed off to the phone's maps app.

- **Seven more Pennsylvania spots proposed (Dec 26):** Struble Lake, Breezyview, Chickies Rock and Belmont Plateau (the first sunrise-only one) for Pottstown; Mount Nittany, Jo Hays Vista and Colyer Lake for State College. None are live until someone approves them on the review page. Left out: Stroud Preserve and ChesLen (they close at sunset and shut one day a week, and we couldn't tell which hill faces west) and Bald Eagle State Park (its lake overlook faces south-east).

## Known limits of a web app

- iPhone only delivers push to an app added to the Home Screen and opened from its icon.
- No background location, so alerts use the saved home area.
- All alerts are sent by the server on a schedule.

## Added Dec 22: sightings, fair lateness, new home

- **"Sun's gone" button** (`/gone`): someone watching taps when the sun drops, then picks the spot. `lib/checks.ts` turns that into a correction for the spot, strongest near the same time of year. Taps more than 30 minutes off are ignored. For a "Just me" spot the correction stays on the phone.
- **`plan.leave` and `plan.last`**: `leave` includes time to settle in; `last` is the latest leave that still sees the sun go. Between them the app says "Leave now", and a spot only counts as missed after `last`. Past that, the spot page says when the afterglow can still be caught.
- **Home**: one big pick with its photo and a live countdown, the others as small rows. The top one is always one that can still be reached.
- **Main photos**: an uploaded photo shows in that spot's photos right away. It becomes the main picture (home, Spots, top of the page) only when picked on `/review`. Shared lists use their newest photo without review.
- **Sunrise and sunset are separate**: `sunrise.ok` decides whether a spot is offered for sunrise. Terrain alone can't tell which way an overlook is cleared, so this needs people who have been there. Monocacy is sunset only.
- **Editing a private or shared spot**: name and walk time, from the spot page. In a list, only the person who added it or the owner can.
- **Drive from here**: `here` cookie, rounded to about a kilometre, wears off after 3 hours. It only changes what this phone shows. The saved home area and alerts stay as they were.
- **Spots tab** lists every place, whatever Next is set to, with a line for sunset and for sunrise where each applies. Private spots can be marked sunset, sunrise or both.
- **Rating the place** (`place_stars`): five small sunsets, one per phone, no words. Separate from Dud to Magic, which rate one night's sky.
- **Home Screen push**: on a phone, setup has no quiet way past the install step, and the website always shows a "Get the app" bar that opens `/install`. It never shows inside the app.
- **Living sky** (`components/LivingSky.tsx`, `lib/nightSky.ts`): the home picture is the sky right now from the home area (or "here"). Sun height, moon phase and tilt, 624 stars and 32 constellations are computed on the phone. It does not show clouds. Star data: d3-celestial, BSD 3-Clause (see `lib/stars.LICENSE`).

## Added Dec 23: how was it?

- **Trips** (`outings`, cookie `out`): "I'm going", "Sun's gone" and "I'm in" on a plan remember the trip. Home asks from 20 minutes after until a day and a half later. Phones with alerts on get one message after the walk and drive home, 9:30 pm at the latest. The server keeps the spot's id and never its location, for 14 days.
- **`/after/[id]`**: sky (Dud to Magic), a photo, sunset/sunrise/both, and the place. Everything can be skipped. Replaces `/rate`, which forwards here.
- **Said against saw**: what we called it when they set out is stored next to what they saw. `/review` lists the last 30.
- **Sunset or sunrise, from people** (`facing_votes`): three or more answers with three quarters agreeing can take a public spot off one end of the day. Adding one always waits for `/review`, because a gate may be shut at that hour.

## Added Dec 25: two people, and new areas

- Shanin and his dad both work on this now, each with their own Claude. Changes go through pull requests (`CONTRIBUTING.md`). GitHub runs the tests and build on each one.
- First area outside Pennsylvania: New Hampshire. How to add it is in `docs/ADDING_SPOTS.md`. Three groups are on the review list: North Sandwich, Epping and the White Mountains. None has been checked on the ground yet.
- Massachusetts: four spots near Salem and Boston are on the review list. They're within 100 miles of Epping, so people there see both states' spots together.
- Connecticut: Gulf Beach in Milford and Wickham Park in Manchester are on the review list. Wickham is closed November through March, and the app can't hide a spot by season yet.
- Maine to Florida: one spot in each of the 13 other Eastern states along the way is on the review list (ME, VT, RI, NY, NJ, DE, MD, VA, WV, NC, SC, GA, FL). It's a start, not full coverage: the home screen likes three within an hour. Blue Hill Overlook in Maine is shut to cars from December to mid-April.
- `npm test` checks every entry in `lib/candidates.json`.
