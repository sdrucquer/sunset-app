import Link from "next/link";

// Shown on every screen while the numbers are placeholders.
export default function TestNote() {
  return (
    <div className="foot">
      <p>Early test build. Sunset times are real. Drive, walk and ridge times are placeholders.</p>
      <p style={{ marginTop: 4 }}>
        <Link href="/feedback" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }}>Send feedback</Link>
        <Link href="/suggest" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }}>Suggest a spot</Link>
      </p>
    </div>
  );
}
