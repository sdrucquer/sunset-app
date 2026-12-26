# Adding spots

Three ways. All of them end with a person approving the spot on the review page.

| Way | Good for | Code? |
| --- | --- | --- |
| **A. In the app** | One place you're standing at, or know well | No |
| **B. In `lib/candidates.json`** | Several researched places, a new area | A pull request |
| **C. Private** | Your own porch, a friend's field | No, and never in this repo |

## A. In the app

Spots tab, **Add a spot**. Drop one pin where you stand and one where you park, then choose the public option. It goes to the review page (`/review`, linked from You). Whoever has the passcode presses **Check the hills**, writes one line about it, and approves.

This is the easiest way, and pins placed while standing there beat anything found online. These spots start as "not checked for sunrise".

## B. Researched spots

1. Add entries to the end of `lib/candidates.json` on a branch.
2. Run `npm test`. It checks every entry for missing fields and impossible pins.
3. Open a pull request ([CONTRIBUTING.md](../CONTRIBUTING.md)). List your sources and what you couldn't confirm.
4. After it's merged, the spots show up on `/review` under "Found for you". **They are not live yet.**
5. On each one press **Check the hills** (about 20 seconds), read the result, then **Approve** or pass.
6. If the spot is offered for sunrise, survey the east side too: open `https://sunset-app-nu.vercel.app/api/terrain?spot=THE-ID&side=east` once and wait for numbers. The button only does the west.
7. Open the spot in the app and check that its times make sense.

Don't add to `lib/spots.ts`. Those three are the original spots, and they go live without review.

Fixing a spot later is a change to its entry in `candidates.json`. Approved spots pick it up when it's merged. Keep the `id` the same: ratings, photos and sightings hang off it. If you move `view`, the hills need checking again at the new pin.

### What makes a good spot

- **You can legally be there at sunset.** This decides it. Find the opening hours from whoever runs the place. Many parks close at sunset or dusk.
- **It's open toward the sun.** Sunsets run from roughly south-west in December to north-west in June, sunrises from south-east to north-east. A north-facing ledge is no good however famous it is.
- **Trees.** The app sees hills but not trees, so read trip reports and look at photos taken there.
- **The walk back is in the dark.** Prefer short, clear walks. Say so when it's steep or easy to lose.
- Several spots within an hour of each other beat one famous one. The home screen offers three.

### The entry

```json
{
  "spot": {
    "id": "example-ledge",
    "name": "Example Ledge",
    "town": "Exampleville",
    "tag": "",
    "blurb": "A flat ledge above the lake, open to the west.",
    "park": { "lat": 43.00001, "lon": -72.00001 },
    "view": { "lat": 43.00101, "lon": -72.00201 },
    "coordSource": "Trailhead and ledge from OpenStreetMap. Not checked on the ground.",
    "parkAt": "the trailhead lot",
    "walkWord": "hike",
    "fallbackHikeMin": 15,
    "fallbackEarlyMin": 10,
    "trees": { "heightM": 20, "clearM": 400 },
    "trail": { "metres": 900, "climb": 60 },
    "sunrise": { "ok": false, "note": "Faces west" },
    "access": "Open dawn to dusk",
    "accessOk": false,
    "accessSource": "Town website, checked Dec 2026",
    "facts": ["The last stretch is steep", "No cell signal at the lot"],
    "mapsQuery": "43.00001,-72.00001"
  },
  "verdict": "maybe",
  "why": "Great view, but the gate may close at sunset.",
  "sources": [{ "label": "Town page", "url": "https://example.com" }]
}
```

| Field | What to put |
| --- | --- |
| `id` | Lowercase words with hyphens. Unique and permanent. Never start it with `mine-` or `list-` |
| `tag` | Leave empty |
| `blurb`, `facts` | Plain and friendly, in your own words. Say what it's like, not how to photograph it |
| `park`, `view` | Decimal degrees, five places. `view` is **where you stand**, which often isn't the summit pin. At Monocacy Hill the overlook is five minutes past the top |
| `coordSource` | Where the pins came from, and "Not checked on the ground" until someone has been |
| `trees` | Our guess. `heightM`: how tall (about 20 in woods, 0 on open ground or above treeline). `clearM`: metres of open ground in front before trees start. A cliff well above the treetops can be 3000 |
| `trail` | One-way walking distance in metres and climb in metres, from a map or trail page. Leave it out and the app asks a walking map, which often doesn't know small trails |
| `fallbackHikeMin`, `fallbackEarlyMin` | Honest guesses, used only when a lookup fails |
| `settleMin` | Optional. Minutes to be there before the sun goes, if 10 isn't safe. Use 20 when the trees are unknown |
| `sunrise.ok` | `true` only if it faces east **and** you can get in before dawn |
| `access`, `accessOk` | `accessOk` is `true` only if you confirmed it's open at sunset. Otherwise the app tells people to check first |
| `accessSource` | Who said so, and when you looked |
| `photo` | Optional: `src`, `credit`, `link` and, where needed, `licence`. Free-licence photos only. Wikimedia Commons is a good source |
| `verdict`, `why` | `strong`, `maybe` or `skip`, and one honest line for the person approving |
| `people` | Optional. A short summary of what visitors say, never copied text |

**Never make up a number or a pin.** If you can't confirm something, write that in `coordSource` or `why`. A wrong leave-by time means someone misses the sunset, or gets caught on a trail in the dark.

### How to find the facts

- **Pins and trails:** OpenStreetMap, then check the satellite picture. Trail pages are good for distance and climb.
- **Hours and rules:** the park, town, land trust or forest that runs it. A blog post is a lead, not proof.
- **Which way it faces:** photos taken there at sunset, and the direction from `view` to open ground on a map.

## C. Private spots

In the app: Add a spot, then **Just me**. It can go in a shared list for family or friends. Private spots are never in this repo, even as an example or a test.

## Starting a new area: New Hampshire

Everything the app relies on covers New Hampshire: elevation, weather, roads and the Eastern time zone. Things to know before the first spots go in:

- **Add at least three within about an hour of each other,** because the home screen offers three. People only see spots within about 100 miles of them (`lib/areas.ts`), so New Hampshire and Pennsylvania don't mix.
- **Set the home area to a town there** to see what people there will see. Type the state too, and check that the app found the right town.
- **Drive times on the review page are from Pottstown, PA,** so they'll look huge. That's expected.
- **Real hills matter more.** A ridge to the west can take the sun 20 minutes or more early. Always read the hill check before approving.
- **Close to Canada,** land over the border counts as sea level, so a skyline that way may be too low.
- **Check the season:** roads and gates that shut for winter, ice, mud season, and any parking pass. Put it in `facts`.
- **Your friend's place is private** (section C). So is their road and any pin near it.

## Outside the US: Madrid

Each spot runs on its own local clock (`lib/zone.ts`), so any time zone works. Ground heights switch by place too: 10 m data in the US, 25 m in Europe, 30 m elsewhere (`datasetFor` in `lib/horizon.ts`). The coarser data smooths small hills, so trust it a little less.

Typing a town and satellite pictures cover the US and Spain so far. For another country, add it to `countrycodes` in `app/api/geocode` and `app/api/places`, add satellite tiles in `components/PinMap.tsx`, and widen the pin check in `tests/candidates.test.ts`. Temperatures still show in Fahrenheit everywhere.

In a city, `park` can be the park entrance people arrive at. Say which metro stop in `facts`.

### Something to paste to your Claude

> Read CLAUDE.md, CONTRIBUTING.md and docs/ADDING_SPOTS.md in github.com/sdrucquer/sunset-app. Find five good sunset spots within an hour of [TOWN], New Hampshire. Confirm the hours, the pins, the walk and which way each one faces from real sources, and tell me what you couldn't confirm. Show me the list first. When I say yes, add them to lib/candidates.json on a new branch, run the tests, and open a pull request. Don't push to main.

## After it's live

The best data is someone standing there:

- Tap **Sun's gone** the moment the sun drops. It corrects that spot's times.
- Answer **How was it?** afterwards: the sky, a photo, and whether the place is good for sunset, sunrise or both.
- If a pin or walk time is off, fix the entry in a pull request, or send feedback in the app.
