import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import { InTime } from "@/components/Countdown";
import GoneCard, { sunsetNow } from "@/components/GoneCard";
import GlowStrip from "@/components/GlowStrip";
import Lock from "@/components/Lock";
import MinePhotos, { MineCover } from "@/components/MinePhotos";
import MineTools from "@/components/MineTools";
import ReportButton from "@/components/ReportButton";
import Sky from "@/components/Sky";
import Skyline from "@/components/Skyline";
import TestNote from "@/components/TestNote";
import Stars from "@/components/Stars";
import StarPick from "@/components/StarPick";
import { readStars } from "@/lib/stars";
import WhereFrom from "@/components/WhereFrom";
import { isHere, readHomeLabel } from "@/lib/home";
import { myLists } from "@/lib/lists";
import { me } from "@/lib/people";
import { loadSpotPlan, rateSpot, type When } from "@/lib/next";
import { chance } from "@/lib/plan";
import { POST_WORDS, readPosts } from "@/lib/posts";
import { ampm, clockAp, dayLabel, dayWord, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function SpotPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<When> }) {
  const { id } = await params;
  const now = new Date();
  const data = await loadSpotPlan(id, await searchParams, now);
  if (!data) notFound();
  const { plan, spot, day } = data;
  const onlyMe = spot.id.startsWith("mine-");
  const [stars, here, homeLabel, rating, posts] = await Promise.all([readStars(), isHere(), readHomeLabel(), rateSpot(plan, day, now), onlyMe ? [] : readPosts(spot.id)]);
  const [who, lists] = spot.id.startsWith("list-") ? await Promise.all([me(), myLists()]) : [null, []];
  const list = lists.find((l) => l.spots.some((x) => x.id === spot.id));
  const inList = list?.spots.find((x) => x.id === spot.id);
  const sunset = plan.kind === "sunset";
  const photos = posts.filter((p) => p.hasPhoto);
  const reviews = posts.filter((p) => p.words || p.rating);
  const w = rating?.forecast.weather;
  const left = chance(plan, now);
  const behind = Math.max(1, Math.round((now.getTime() - plan.leave.getTime()) / 60000));
  const over = (sunset ? plan.twilight : plan.ridge) < now;
  const q = whenQuery(day);
  // A new upload shows further down with the other photos. Only a picked one goes up here.
  const cover = spot.photo;

  const skylineLine =
    plan.lostMin === 0
      ? `The view to the ${plan.sunDirection} is open, so the sun ${sunset ? "sets" : "comes up"} at about the official time.`
      : plan.lostMin < 0
        ? `You're high above the land to the ${plan.sunDirection}, so you ${sunset ? "keep the sun" : "see the sun"} about ${-plan.lostMin} min ${sunset ? "longer" : "sooner"} than the official time.`
        : sunset
          ? `Hills to the ${plan.sunDirection} hide the sun about ${plan.lostMin} min before the official ${plan.officialStr}. We already allow for it.`
          : `Hills to the ${plan.sunDirection} hold the sun back about ${plan.lostMin} min. The color starts well before that.`;

  return (
    <>
      <div className="hero" style={{ height: "calc(236px + env(safe-area-inset-top))", background: cover ? `#3A2350 url("${cover.src}") center / cover no-repeat` : "#2A1A47" }}>
        {!cover && plan.horizon && <Skyline hero horizon={plan.horizon} at={spot.view} official={plan.official} edge={plan.ridge} kind={plan.kind} />}
        {!cover && !plan.horizon && <Sky height={236} mood={sunset ? "tonight" : "sunrise"} />}
        {onlyMe && <MineCover id={spot.id} />}
        <BackLink href={`/${q}`} label="Back to the picks" />
        {cover?.credit && (
          <span className="note" style={{ position: "absolute", right: 12, bottom: 10, color: "#FFF4E6", background: "rgba(23,17,31,0.75)", padding: "2px 6px", borderRadius: 6, fontSize: 11 }}>
            {cover.link ? <a href={cover.link} style={{ color: "inherit" }}>{cover.credit}</a> : cover.credit}
            {cover.licence && <>{" · "}<a href={cover.licence.url} style={{ color: "inherit" }}>{cover.licence.name}</a></>}
          </span>
        )}
      </div>

      <main className="body" style={{ gap: 20 }}>
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="display h1">{spot.private && <Lock />}{spot.name}</h1>
          <Stars score={stars.get(spot.id)} size={15} />
          <div className="row" style={{ gap: 10 }}>
            {rating && <strong className={rating.score >= 65 ? "gold" : undefined} style={{ fontSize: 16 }}>{rating.word}</strong>}
            {rating && <span style={{ width: 96 }}><GlowStrip score={rating.score} faded={rating.early} /></span>}
            <span className="note" style={{ fontSize: 14 }}>{dayWord(day.date, "long", now, day.tz)}{w ? ` · ${w.tempF}° ${w.label.toLowerCase()}` : ` · ${dayLabel(day.date).replace(/^\w+, /, "")}`}</span>
          </div>
        </div>

        <section className="leaveby" aria-label="When to leave">
          <span className="label">{over ? "That one's over" : left === "now" ? "Leave now" : left !== "time" ? "You needed to leave by" : plan.driveMin === 0 ? "Head out by" : "Leave by"}</span>
          <span className="figure">{plan.leaveStr}<small>{ampm(plan.leave, plan.tz)}</small></span>
          {!over && <span className="sub">{left === "time" ? <InTime iso={plan.leave.toISOString()} startMin={Math.round((plan.leave.getTime() - now.getTime()) / 60000)} /> : left === "now" ? `${behind} min behind, but you'd still see all of it.` : left === "glow" ? "The sun would be gone when you got there, but you'd catch the color after." : "Too late for this one."}</span>}
        </section>

        <dl className="three">
          <div><dt>Drive</dt><dd>{plan.driveMin}<small> min</small></dd></div>
          <div><dt>{spot.walkWord === "hike" ? "Hike" : "Walk"}</dt><dd>{plan.hikeMin}<small> min</small></dd></div>
          <div><dt>{sunset ? "Sun gone" : "First color"}</dt><dd>{sunset ? plan.ridgeStr : plan.atViewStr}</dd></div>
        </dl>
        {!over && <WhereFrom from={homeLabel} here={here} />}

        <div className="stack" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 10 }}>
            <Link href={over ? "/" : `/leave/${spot.id}${q}`} className="btn" style={{ flex: 1 }}>{over ? "See the next one" : "I’m going"}</Link>
            <Link href={over ? `/plan/new?spot=${spot.id}&k=${day.kind}` : `/plan/new${q}&spot=${spot.id}`} className="btn ghost" style={{ width: "auto", fontSize: 15 }}>Invite</Link>
          </div>
          <p className="note" style={{ textAlign: "center", color: sunset && spot.accessOk ? undefined : "#FFC56B" }}>{sunset ? spot.access : spot.sunrise.note}</p>
        </div>

        {sunset && sunsetNow(plan.ridge, plan.official, now) && <GoneCard spot={spot.id} />}
        <p className="sub">{spot.blurb}</p>

        {!onlyMe && <StarPick id={spot.id} score={stars.get(spot.id)} />}
        {onlyMe ? <MinePhotos id={spot.id} name={spot.name} /> : <section className="stack" style={{ gap: 12 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="h2">Photos and reviews</h2>
            {posts.length > 0 && <Link href={`/spot/${spot.id}/add`} style={{ display: "flex", alignItems: "center", minHeight: 44, fontSize: 14, fontWeight: 600, textDecoration: "none" }}>Add yours</Link>}
          </div>
          {photos.length > 0 && (
            <div className="photos">
              {photos.map((p) => (
                <figure key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/posts/${p.id}/photo`} alt={`${spot.name}${p.name ? `, by ${p.name}` : ""}`} loading="lazy" />
                  <figcaption className="note">{p.name ?? p.when}<ReportButton id={p.id} shared={spot.private} /></figcaption>
                </figure>
              ))}
            </div>
          )}
          {reviews.map((p) => (
            <article key={p.id} className="stack" style={{ gap: 3 }}>
              <span className="row" style={{ gap: 8, fontSize: 14 }}><strong>{p.name ?? "Someone"}</strong>{p.rating && <span className="gold" style={{ fontWeight: 600 }}>{POST_WORDS[p.rating]}</span>}<span className="note">{p.when}</span>{!p.hasPhoto && <span style={{ marginLeft: "auto" }}><ReportButton id={p.id} shared={spot.private} /></span>}</span>
              {p.words && <p className="sub" style={{ overflowWrap: "anywhere" }}>{p.words}</p>}
            </article>
          ))}
          {posts.length === 0 && <Link href={`/spot/${spot.id}/add`} className="btn ghost" style={{ borderStyle: "dashed", minHeight: 64 }}>Be the first to add a photo or review</Link>}
          {!spot.private && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.mapsQuery)}`} className="quiet-link" style={{ color: "#FFC56B" }}>Read reviews on Google Maps</a>}
        </section>}

        {spot.private && <MineTools id={spot.id} name={spot.name} walk={spot.walkMin} good={spot.sunset === false ? "r" : spot.sunrise.ok ? "" : "s"} hillsDone={plan.horizon != null} list={list && inList ? { id: list.id, name: list.name, canRemove: inList.mine || list.owner === who?.id } : undefined} />}

        <div className="stack more">
          <details>
            <summary>The plan, step by step</summary>
            <ol className="timeline">
              <li><span className="t">{plan.leaveStr}</span><span className="dot" /><span className="what">Leave home</span></li>
              <li><span className="t">{plan.parkStr}</span><span className="dot" /><span className="what">Park at {spot.parkAt}</span></li>
              {!sunset && plan.park < plan.twilight && plan.twilight < plan.atView && <li className="last"><span className="t">{plan.twilightStr}</span><span className="dot" /><span className="what">Light enough to see. Bring a light until then</span></li>}
              <li className={sunset ? undefined : "key"}><span className="t">{plan.atViewStr}</span><span className="dot" /><span className="what">{sunset ? `At the view, ${plan.settleMin} minutes early` : "At the view for the first color"}</span></li>
              <li className="key"><span className="t">{plan.ridgeStr}</span><span className="dot" /><span className="what">The sun {sunset ? "drops behind" : "clears"} the hills</span></li>
              {sunset && <li className="last"><span className="t">{plan.twilightStr}</span><span className="dot" /><span className="what">Dark. Bring a light</span></li>}
            </ol>
          </details>
          <details>
            <summary>Where the sun {sunset ? "goes" : "comes up"}</summary>
            <div className="stack" style={{ gap: 10 }}>
              {plan.horizon && <Skyline horizon={plan.horizon} at={spot.view} official={plan.official} edge={plan.ridge} kind={plan.kind} />}
              <p className="sub">{skylineLine}</p>
              {plan.horizon && <p className="note">Black is the real shape of the land. The dashed line adds trees, which is our guess.</p>}
              {plan.terrainReal && plan.lostMin >= 35 && <p className="note" style={{ color: "#FFC56B" }}>That&rsquo;s a lot of sun to lose, so we may have the wrong standing point. Treat this time as rough until someone checks it.</p>}
            </div>
          </details>
          {spot.facts.length > 0 && <details>
            <summary>Good to know</summary>
            <ul className="facts">{spot.facts.map((f) => <li key={f}>{f}</li>)}</ul>
          </details>}
          <details>
            <summary>How these times were worked out</summary>
            <div className="stack" style={{ gap: 8 }}>
              <div className="kv"><span>Drive</span><span>{`${(plan.driveKm / 1.609).toFixed(1)} mi from ${here ? "where you are now" : homeLabel}${plan.driveReal ? "" : " (rough estimate; road lookup failed)"}${plan.rushHour ? ", plus 15% for weekday traffic" : ""}. Not live traffic`}</span></div>
              <div className="kv"><span>{spot.walkWord === "hike" ? "Hike" : "Walk"}</span><span>{plan.hikeMetres != null ? `${(plan.hikeMetres / 1609).toFixed(1)} mi and ${Math.round((plan.hikeClimb ?? 0) * 3.28)} ft of climb${plan.hikeReal ? "" : " (straight-line estimate)"}` : "Stored estimate"}</span></div>
              <div className="kv"><span>{sunset ? "Sun hidden early" : "Sun held back"}</span><span>{plan.terrainReal ? `${plan.lostMin} min${plan.checked ? `, corrected by ${plan.checked} ${plan.checked === 1 ? "sighting" : "sightings"} from people who were there` : ` with trees, ${plan.lostToLandMin} from the land alone`}` : `${plan.lostMin} min (stored estimate)`}</span></div>
              <div className="kv"><span>{sunset ? "Settle-in time" : "First color"}</span><span>{sunset ? `${plan.settleMin} min before the sun goes` : "25 min before the official sunrise"}</span></div>
              {rating && <div className="kv"><span>Rating</span><span>{rating.forecast.score} for the sky here{rating.score !== rating.forecast.score ? `, ${rating.score} after the hills` : ""}. <Link href={`/forecast/${day.date}?k=${plan.kind}`}>See the forecast</Link></span></div>}
              <div className="kv"><span>Hours</span><span>{spot.accessSource}</span></div>
              <p className="note">{spot.coordSource} Official {plan.kind}: {clockAp(plan.official, plan.tz)}.</p>
            </div>
          </details>
        </div>
        <TestNote estimated={!plan.driveReal || !plan.terrainReal} />
      </main>
    </>
  );
}
