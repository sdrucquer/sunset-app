import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import GetApp from "@/components/GetApp";
import { MoveCode } from "@/components/MeParts";
import { me } from "@/lib/people";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Get the app" };

export default async function InstallPage() {
  const known = Boolean(await me().catch(() => null));
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 14 }}>
      <BackLink href="/" label="Back" />
      <GetApp>{known && <MoveCode />}</GetApp>
    </main>
  );
}
