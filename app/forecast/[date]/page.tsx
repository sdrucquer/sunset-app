import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import GlowStrip from "@/components/GlowStrip";
import SunHours from "@/components/SunHours";
import TestNote from "@/components/TestNote";
import WeatherIcon from "@/components/WeatherIcon";
import { getForecast, type Weather } from "@/lib/forecast";
import { readHome, readPace } from "@/lib/home";
import { plansFor, readKind } from "@/lib/next";
import { ampm, clockAp, dayLabel, dayWord, isYmd, sunDay, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function wear(w: Weather): string {
  const f = w.feelsF;
  const base = f < 20 ? "Winter coat, hat and gloves. You'll be standing still." : f < 36 ? "Warm coat, hat and gloves." : f < 50 ? "A warm jacket, and gloves if you run cold." : f < 62 ? "A jacket or a thick sweater." : f < 74 ? "A light layer for once the sun is gone." : "T-shirt weather.";
  return base + (w.windMph >= 15 ? " It'll be windy up top, so bring a shell." : "") + (w.rain >= 30 ? " Pack a rain jacket." : "");
}

export default async function DayPage({ params, searchParams }: { params: Promise<{ date: string }>; searchParams: Promise<{ k?: string }> }) {
  const { date } = await params;
  if (!isYmd(date)) notFound();
  const [kind, home, pace] = await Promise.all([readKind((await searchParams).k), readHome(), readPace()]);
  const day = sunDay(home, kind, date);
  const now = new Date();
  const [f, plans] = await Promise.all([getForecast(home, day, now), plansFor(day, home, pace, true)]);
  const near = [...plans].sort((a, b) => Number(b.spot.private ?? false) - Number(a.spot.private ?? false) || a.driveMin - b.driveMin).slice(0, 5);
  const w = f?.weather;

  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 14 }}>
      <BackLink href={`/forecast?k=${kind}`} label="Back to the week" />
      <span className="label">
        {dayWord(date, "long", new Date(), day.tz)}&rsquo;s {kind} · {dayLabel(date).replace(/^\w+, /, "")} · {clockAp(day.time, day.tz)}
      </span>
      {!f ? (
        <>
          <h1 className="display h1">No forecast for this day.</h1>
          <p className="sub">Either it&rsquo;s too far off or the weather service didn&rsquo;t answer. The leave-by times below still work.</p>
        </>
      ) : (
        <>
          <div className="stack" style={{ gap: 10 }}>
            <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
              <h1 className="display" style={{ fontWeight: 800, fontSize: 52, lineHeight: "52px", color: f.early ? undefined : "#FFC56B" }}>{f.word}</h1>
              {!f.early && <span className="note" style={{ paddingBottom: 6 }}><strong style={{ fontSize: 17, color: "#FFF4E6" }}>{f.score}</strong> out of 100</span>}
            </div>
            <GlowStrip score={f.score} faded={f.early} />
            <p className="sub">{f.sentence}{f.early && " This is an early look. It can change a lot before the day."}</p>
          </div>

          <SunHours moments={f.moments} official={day.time} kind={kind} tz={day.tz} />

          {w && (
            <section className="card stack" style={{ gap: 10, borderColor: "transparent" }}>
              <div className="weatherline">
                <WeatherIcon icon={w.icon} label={w.label} size={38} />
                <span className="stack" style={{ gap: 1 }}>
                  <strong style={{ fontSize: 17 }}>{w.tempF}° and {w.label.toLowerCase()}</strong>
                  <span className="note">Feels like {w.feelsF}° · wind {w.windMph} mph · {w.rain}% chance of rain</span>
                </span>
              </div>
              <p className="note" style={{ color: "#E2D2E8" }}><strong>What to wear:</strong> {wear(w)}</p>
            </section>
          )}
        </>
      )}

      <section className="stack" style={{ gap: 8 }}>
        <h2 className="h2">When to leave</h2>
        {near.map((p) => (
          <Link key={p.spot.id} href={`/spot/${p.spot.id}${whenQuery(day)}`} className="card row" style={{ justifyContent: "space-between", gap: 12, minHeight: 56, padding: "10px 16px", color: "#FFF4E6", textDecoration: "none", borderColor: "transparent" }}>
            <span className="stack" style={{ gap: 1 }}><strong style={{ fontSize: 15 }}>{p.spot.name}</strong><span className="note">{p.driveMin} min drive · {p.hikeMin} min {p.spot.walkWord}</span></span>
            <span className="pick-time"><strong style={{ fontSize: 22, lineHeight: "26px" }}>{p.leaveStr} <small>{ampm(p.leave, p.tz)}</small></strong></span>
          </Link>
        ))}
      </section>

      {f && (
        <section className="card stack" style={{ gap: 16, borderColor: "transparent" }}>
          <h2 className="h2">What&rsquo;s helping and hurting</h2>
          {f.factors.map((x) => {
            const share = x.points / x.max;
            return (
              <div key={x.key} className="stack" style={{ gap: 6 }}>
                <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
                  <strong style={{ fontSize: 14 }}>{x.label}</strong>
                  <span className="note" style={{ whiteSpace: "nowrap", color: share >= 0.65 ? "#FFC56B" : undefined }}>{share >= 0.65 ? "Helping" : share >= 0.35 ? "Mixed" : "Hurting"}</span>
                </div>
                <div className="meter" role="img" aria-label={`${x.points} of ${x.max} points`}><i style={{ width: `${Math.round(share * 100)}%`, background: share >= 0.35 ? undefined : "#A894B0" }} /></div>
                <span className="note">{x.note} {x.value[0].toUpperCase() + x.value.slice(1)}.</span>
              </div>
            );
          })}
        </section>
      )}

      {f && (
        <details className="card" style={{ borderColor: "transparent" }}>
          <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600, minHeight: 28 }}>How the rating is worked out</summary>
          <div className="stack" style={{ gap: 8, marginTop: 10 }}>
            <div className="kv"><span>Our score</span><span>{f.ours}</span></div>
            <div className="kv"><span>Sunsethue</span><span>{f.sunsethue ?? (f.early ? "Not available this far out" : "No answer")}</span></div>
            {f.sunsethue != null && Math.abs(f.ours - f.sunsethue) >= 25 && <p className="note" style={{ color: "#FFC56B" }}>These two disagree by a lot, so treat the rating as uncertain.</p>}
            <p className="note">
              When both answer, the rating is their average. Dud is under 40, Good 40 to 64, Great 65 to 84, Magic 85 and up. The bars above are our own score, from Open-Meteo weather at your home area and at three points out to 250 km toward the sun. This is a first version, and it gets tuned
              against the ratings people send.
            </p>
          </div>
        </details>
      )}
      <TestNote estimated={near.some((p) => !p.driveReal || !p.terrainReal)} />
    </main>
  );
}
