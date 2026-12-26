import Link from "next/link";

// Shown on every screen during the beta. `estimated` is true when a drive or a skyline hasn't been measured and a stored guess was used.
export default function TestNote({ estimated = false }: { estimated?: boolean }) {
  return (
    <div className="foot">
      <p>
        {estimated
          ? "Beta. We couldn't measure the drive or the hills for everything here, so some times are rough estimates."
          : "Beta. Times come from public map and terrain data and have not been checked on the ground yet."}
      </p>
      <p style={{ marginTop: 4 }}>
        <Link href="/feedback" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }}>Send feedback</Link>
        <Link href="/suggest" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }}>Suggest a spot</Link>
      </p>
    </div>
  );
}
