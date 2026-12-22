import BackLink from "@/components/BackLink";
import { SuggestForm } from "@/components/NoteForms";
import { myLists } from "@/lib/lists";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ list?: string }> }) {
  const [{ list }, lists] = await Promise.all([searchParams, myLists().catch(() => [])]);
  const start = lists.find((l) => l.id === list)?.id;
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href={start ? `/l/${start}` : "/spots"} label="Back" />
      <SuggestForm lists={lists.map((l) => ({ id: l.id, name: l.name }))} start={start} />
    </main>
  );
}
