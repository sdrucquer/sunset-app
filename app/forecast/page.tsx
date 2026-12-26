import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import GlowStrip from "@/components/GlowStrip";
import KeepFresh from "@/components/KeepFresh";
import SunSwitch from "@/components/SunSwitch";
import TabBar from "@/components/TabBar";
import Waiting from "@/components/Waiting";
import WeatherIcon from "@/components/WeatherIcon";
import { loadWeek } from "@/lib/next";
import { clock, dayLabel, dayWord } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata: Metadata = { title: "The week ahead" };

export default async function WeekPage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k } = await searchParams;
  return (
    <Suspense key={k} fallback={<Waiting />}>
      <Week k={k} />
    </Suspense>
  );
}

async function Week({ k }: { k?: string }) {
  const { kind, days } = await loadWeek(k);
  const rated = days.filter((d) => d.forecast);
  const top = rated.reduce<(typeof rated)[number] | null>((a, b) => (!a || b.forecast!.score > a.forecast!.score ? b : a), null);
  const best = top && top.forecast!.score >= 40 ? top : null;

  return (
    <>
      <KeepFresh />
      <main className="body" style={{ paddingTop: "calc(20px + env(safe-area-inset-top))", gap: 14 }}>
        <div><SunSwitch kind={kind} path="/forecast" /></div>
        <h1 className="display h1">The next 7 {kind}s</h1>
        {rated.length === 0 ? (
          <p className="sub">The weather service didn&rsquo;t answer. Leave-by times still work. Try again in a few minutes.</p>
        ) : best ? (
          <p className="sub">
            Best of the week: <strong className="gold">{dayWord(best.day.date, "long", new Date(), best.day.tz)}</strong>. {best.forecast!.early ? "It's still far off, so check back closer to the day." : best.forecast!.sentence}
          </p>
        ) : (
          <p className="sub">Nothing special in sight. Cloud changes fast, so check back tomorrow.</p>
        )}
        <ul className="week">
          {days.map(({ day, forecast: f }) => (
            <li key={day.date} className={best?.day.date === day.date ? "best" : undefined}>
              <Link href={`/forecast/${day.date}?k=${kind}`}>
                <span className="d">{dayWord(day.date, "short", new Date(), day.tz)}<small>{clock(day.time, day.tz)}</small></span>
                {f?.weather ? <WeatherIcon icon={f.weather.icon} label={f.weather.label} /> : <span />}
                <span className="t">{f?.weather ? `${f.weather.tempF}°` : ""}</span>
                {f ? <GlowStrip score={f.score} faded={f.early} /> : <span />}
                <span className="r" style={{ color: f?.early ? "#C9B8CF" : f && f.score >= 65 ? "#FFC56B" : undefined }}>
                  {f?.word ?? "No data"}
                  {f?.early && <small>Early look</small>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="note">
          Weather is for the minute of {kind} on {dayLabel(days[0].day.date)} and after, at your home area. The first few days get a full rating. Later ones are an early look, because cloud is hard to call that far out.
        </p>
      </main>
      <TabBar active="next" />
    </>
  );
}
