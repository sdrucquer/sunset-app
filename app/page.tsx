import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import Sky from "@/components/Sky";
import TabBar from "@/components/TabBar";
import TestNote from "@/components/TestNote";
import { readHomeLabel } from "@/lib/home";
import { loadTonight } from "@/lib/tonight";
import { clock, dayLabel } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LEVELS = ["dud", "good", "great", "magic"] as const;

export default async function TonightPage() {
  // First visit on this phone: walk through setup before showing anything else.
  if (!(await cookies()).get("onboarded")) redirect("/welcome");
  const [{ sun, forecast, plans, outlook }, homeLabel] = await Promise.all([loadTonight(), readHomeLabel()]);
  const tooFar = plans.every((p) => p.driveReal && p.driveMin > 120);
  const when = sun.isTomorrow ? "Tomorrow" : "Tonight";

  return (
    <>
      <div className="hero" style={{ height: "calc(264px + env(safe-area-inset-top))" }}>
        <Sky height={264} mood="tonight" label="Sunset sky with the sun meeting a ridge" />
        <div className="hero-text stack" style={{ gap: 8, top: "calc(38px + env(safe-area-inset-top))" }}>
          <span className="label" style={{ color: "#E2D2E8" }}>
            {when} · {dayLabel(sun.date)} · sunset {clock(sun.sunset)}
          </span>
          <h1 className="display" style={{ fontSize: 31, lineHeight: "34px", maxWidth: 300 }}>{forecast ? forecast.headline : "Here's when to leave."}</h1>
          {forecast ? (
            <Link href="/forecast" className="row" style={{ gap: 8, textDecoration: "none", alignSelf: "flex-start", minHeight: 44 }} aria-label={`Rated ${forecast.word}. See why`}>
              <span className="levels">
                {LEVELS.map((l) => (
                  <span key={l} className={l === forecast.level ? "on" : ""}>{l}</span>
                ))}
              </span>
              <span className="pill" style={{ color: "#FFF4E6" }}>Why?</span>
            </Link>
          ) : (
            <span className="pill" style={{ alignSelf: "flex-start", color: "#E2D2E8" }}>Forecast unavailable right now</span>
          )}
        </div>
      </div>

      <main className="body" style={{ gap: 10, paddingTop: 14 }}>
        {sun.isTomorrow && <p className="note">Today&rsquo;s sunset has passed. These are tomorrow&rsquo;s times.</p>}
        <div className="stack" style={{ gap: 2 }}>
          <h2 className="h2">Three ways to catch it</h2>
          <p className="note">
            Drive times from {homeLabel} · <Link href="/setup">Change</Link>
          </p>
        </div>
        {tooFar && (
          <div className="card stack" style={{ gap: 8, borderColor: "#FFC56B" }} role="alert">
            <strong style={{ fontSize: 15 }}>Your home area looks a long way from our spots.</strong>
            <span className="note">It&rsquo;s set {homeLabel}, more than two hours&rsquo; drive from every spot we cover so far, so the times below won&rsquo;t make sense. The address may have matched the wrong town.</span>
            <Link href="/setup" className="btn small">Fix my home area</Link>
          </div>
        )}
        {plans.map((plan, i) => (
          <Link key={plan.spot.id} href={`/spot/${plan.spot.id}`} className={`card pick${i === 0 ? " lead" : ""}`}>
            <span className="pick-main">
              <span className={`tag${i === 0 ? "" : " quiet"}`}>{plan.spot.tag}</span>
              <span className="pick-name">{plan.spot.name}</span>
              <span className="note">
                {plan.driveMin} min drive · {plan.hikeMin} min {plan.spot.walkWord}
              </span>
              <span className="note" style={{ color: plan.spot.accessOk ? "#C9B8CF" : "#FFC56B" }}>{plan.spot.access.split(".")[0].split(":")[0]}</span>
            </span>
            <span className="pick-time">
              <span className="label" style={{ fontSize: 10 }}>Leave by</span>
              <strong>{plan.leaveStr}</strong>
            </span>
          </Link>
        ))}
        {outlook.length > 0 && (
          <section className="card stack" style={{ gap: 8, borderColor: "transparent" }} aria-label="Coming up">
            <span className="label" style={{ fontSize: 11 }}>Coming up</span>
            {outlook.map((o) => (
              <div key={o.date} className="kv"><span>{dayLabel(o.date)}</span><strong className="gold">{o.forecast!.word}</strong></div>
            ))}
          </section>
        )}
        <TestNote estimated={plans.some((p) => !p.driveReal || !p.earlyReal)} />
      </main>
      <TabBar active="tonight" />
    </>
  );
}
