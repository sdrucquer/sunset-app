# Plan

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

## Next up (agreed 22 Dec 2026)

1. **Plan page:** turn an invite into a page to drop in an existing group chat: "I'm in", who's coming, when each person should leave from their own home, and an alert if the sky changes.
2. **Shared lists:** like shared albums, for private spots. Invite by link, members can add, the owner can remove people. Needs a simple sign-in and locations stored on the server, locked to members.
3. **Friends:** build themselves from people who join your lists or plans. No username search.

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

## Known limits of a web app

- iPhone only delivers push to an app added to the Home Screen and opened from its icon.
- No background location, so alerts use the saved home area.
- All alerts are sent by the server on a schedule.
