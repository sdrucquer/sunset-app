import Link from "next/link";

// Shown on every screen during the beta. `estimated` is true when a live lookup failed and a stored number was used.
export default function TestNote({ estimated = false }: { estimated?: boolean }) {
  return (
    <div className="foot">
      <p>
        {estimated
          ? "Beta. A live lookup failed, so some times here are rough stored estimates."
          : "Beta. Times come from public map and terrain data and have not been checked on the ground yet."}
      </p>
      <p style={{ marginTop: 4 }}>
        <Link href="/feedback" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }}>Send feedback</Link>
        <Link href="/suggest" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }}>Suggest a spot</Link>
      </p>
    </div>
  );
}
