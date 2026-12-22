import BackLink from "@/components/BackLink";
import { getForecast } from "@/lib/forecast";
import { readHome } from "@/lib/home";
import { clock, dayLabel, nextSunDay } from "@/lib/sun";

export const dynamic = "force-dynamic";

// The technical breakdown behind the one-word rating.
export default async function ForecastPage() {
  const home = await readHome();
  const sun = nextSunDay(home);
  const f = await getForecast(home, sun.sunset);

  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 12 }}>
      <BackLink href="/" label="Back to tonight" />
      <span className="label">
        {sun.isTomorrow ? "Tomorrow" : "Tonight"} · {dayLabel(sun.date)} · sunset {clock(sun.sunset)}
      </span>
      {!f ? (
        <>
          <h1 className="display h1">No forecast right now.</h1>
          <p className="sub">The weather service didn&rsquo;t answer. The leave-by times still work. Try again in a few minutes.</p>
        </>
      ) : (
        <>
          <div className="row" style={{ gap: 14, alignItems: "flex-end" }}>
            <span className="display gold" style={{ fontWeight: 800, fontSize: 72, lineHeight: "64px" }}>{f.score}</span>
            <div className="stack" style={{ gap: 2, paddingBottom: 4 }}>
              <span className="display" style={{ fontSize: 24, lineHeight: "28px" }}>{f.word}</span>
              <span className="note">out of 100</span>
            </div>
          </div>
          <p className="sub">{f.headline}</p>
          {f.sunsethue != null && (
            <section className="card stack" style={{ gap: 6 }}>
              <strong style={{ fontSize: 15 }}>Two forecasts, averaged</strong>
              <div className="kv"><span>Our score</span><span>{f.ours}</span></div>
              <div className="kv"><span>Sunsethue</span><span>{f.sunsethue}</span></div>
              {Math.abs(f.ours - f.sunsethue) >= 25 && <span className="note" style={{ color: "#FFC56B" }}>These two disagree by a lot tonight, so treat the rating as uncertain.</span>}
            </section>
          )}
          {f.factors.map((x) => (
            <section key={x.key} className="card stack" style={{ gap: 8, borderColor: "transparent" }}>
              <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
                <strong style={{ fontSize: 15 }}>{x.label}</strong>
                <span className="note" style={{ whiteSpace: "nowrap" }}>
                  {x.points} of {x.max}
                </span>
              </div>
              <div className="meter" role="img" aria-label={`${x.points} of ${x.max} points`}>
                <i style={{ width: `${Math.round((x.points / x.max) * 100)}%` }} />
              </div>
              <span className="note" style={{ color: "#E2D2E8" }}>{x.value}</span>
              <span className="note">{x.note}</span>
            </section>
          ))}
          <p className="note">
            {f.sunsethue != null ? "The points below are our own score. " : ""}Weather for the hour around {f.hourLabel} from Open-Meteo, at your home area and about 100 km toward the setting sun. Dud is under 40, Good 40 to 64, Great 65 to 84, Magic 85 and up. This is a first version: the
            weights get tuned against the ratings people send after each sunset.
          </p>
        </>
      )}
    </main>
  );
}
