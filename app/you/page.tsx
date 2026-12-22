import TabBar from "@/components/TabBar";
import YouPanel from "@/components/YouPanel";

export default function YouPage() {
  return (
    <>
      <main className="body" style={{ paddingTop: "calc(40px + env(safe-area-inset-top))", gap: 12 }}>
        <h1 className="display h1">You</h1>
        <YouPanel />
      </main>
      <TabBar active="you" />
    </>
  );
}
