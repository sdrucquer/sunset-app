import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import { CallRow, CandidateCard, FacingCard, LiveRow, PhotoCard, SuggestionCard, UnlockForm } from "@/components/ReviewParts";
import { DEFAULT_HOME } from "@/lib/constants";
import { gateState } from "@/lib/gate";
import { readReview, sunLost } from "@/lib/review";
import { driveMinutes, primeDrives, walkTime } from "@/lib/travel";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata: Metadata = { title: "Review spots", robots: { index: false } };

const ORDER = { strong: 0, maybe: 1, skip: 2 };

export default async function ReviewPage() {
  const state = await gateState();
  const top = { paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 16 };
  if (state !== "open") {
    return (
      <main className="body" style={top}>
        <BackLink href="/you" label="Back" />
        {state === "off" ? <p className="sub">The database isn&rsquo;t connected.</p> : <UnlockForm first={state === "new"} />}
      </main>
    );
  }
  const { suggestions, waiting, live, photos, asked: facing, calls } = await readReview();
  await primeDrives(DEFAULT_HOME, waiting.map((c) => c.spot.park));
  const cards = await Promise.all(
    [...waiting].sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict]).map(async (c) => {
      const [west, east, drive] = await Promise.all([sunLost(c.spot, "west"), sunLost(c.spot, "east"), driveMinutes(DEFAULT_HOME, c.spot.park)]);
      return { c, west, east, drive: drive.minutes, walk: c.spot.trail ? walkTime(c.spot.trail, 1) : null };
    }),
  );
  const asked = await Promise.all(suggestions.map(async (s) => ({ s, west: s.view ? await sunLost({ view: s.view, trees: { heightM: 20, clearM: 400 } }, "west") : null })));

  return (
    <main className="body" style={top}>
      <BackLink href="/you" label="Back" />
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="display h1">Review spots</h1>
        <p className="sub">Approve one and it&rsquo;s in the app within a minute. You can take it out again below.</p>
      </div>
      <h2 className="h2">New photos ({photos.length})</h2>
      <p className="note">{photos.length ? "They already show in each spot's photos. Pick the ones worth using as the main picture." : "Nothing waiting."}</p>
      {photos.map((p) => <PhotoCard key={p.id} p={p} />)}
      {facing.length > 0 && <h2 className="h2" style={{ marginTop: 8 }}>Sunset or sunrise? ({facing.length})</h2>}
      {facing.map((a) => <FacingCard key={a.id} a={a} />)}
      <h2 className="h2" style={{ marginTop: 8 }}>How our calls did ({calls.length})</h2>
      {calls.length === 0 && <p className="note">Nobody has rated a sky yet.</p>}
      {calls.length > 0 && <div className="card stack" style={{ gap: 0, padding: "4px 16px" }}>{calls.map((c) => <CallRow key={c.id} c={c} />)}</div>}
      <h2 className="h2" style={{ marginTop: 8 }}>Sent in by people ({asked.length})</h2>
      {asked.length === 0 && <p className="note">Nothing waiting.</p>}
      {asked.map((a) => <SuggestionCard key={a.s.id} s={a.s} west={a.west} />)}
      <h2 className="h2" style={{ marginTop: 8 }}>Found for you ({cards.length})</h2>
      <p className="note">Drive times are from Pottstown, so spots in other areas look far away.</p>
      {cards.map((x) => <CandidateCard key={x.c.spot.id} {...x} />)}
      <h2 className="h2" style={{ marginTop: 8 }}>Added so far ({live.length})</h2>
      {live.map((s) => <LiveRow key={s.id} id={s.id} name={s.name} />)}
    </main>
  );
}
