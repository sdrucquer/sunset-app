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

- Three tabs (Spots, Tonight, You), forecast score with a factor breakdown, live drive and walk times, and a terrain skyline for the sun-hidden time. All use free public services with no keys: Open-Meteo (weather, air quality, elevation), the OSRM demo router (driving) and the FOSSGIS foot router. These are fine for a beta but need paid or self-hosted replacements before a public launch.
- Still not built: the nightly alert job, tree height data, trail maps, photos.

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
