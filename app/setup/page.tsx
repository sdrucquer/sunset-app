import BackLink from "@/components/BackLink";
import SetupFlow from "@/components/SetupFlow";

export default function SetupPage() {
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 14 }}>
      <BackLink href="/" label="Back to tonight" />
      <svg width="68" height="68" viewBox="0 0 68 68" role="img" aria-label="App icon" style={{ borderRadius: 16, flexShrink: 0 }}>
        <rect width="68" height="24" fill="#2A1A47" />
        <rect y="24" width="68" height="10" fill="#872C62" />
        <rect y="34" width="68" height="8" fill="#EC683B" />
        <rect y="42" width="68" height="8" fill="#FFC56B" />
        <circle cx="44" cy="44" r="8" fill="#FFF0CF" />
        <path d="M0 52 L14 44 L26 50 L38 42 L52 50 L68 44 L68 68 L0 68Z" fill="#3A2350" />
        <path d="M0 62 L16 56 L30 60 L44 54 L56 60 L68 56 L68 68 L0 68Z" fill="#17111F" />
      </svg>
      <div className="stack" style={{ gap: 6 }}>
        <span className="label">Setup</span>
        <h1 className="display h1">Put sunsets on your Home Screen.</h1>
        <p className="sub">Three short steps, then the app tells you when to leave.</p>
      </div>
      <SetupFlow />
    </main>
  );
}
