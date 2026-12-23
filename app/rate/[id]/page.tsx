import { redirect } from "next/navigation";

/** The old address for this. Links already sent out still work. */
export default async function RatePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  redirect(`/after/${encodeURIComponent((await params).id)}?${new URLSearchParams(await searchParams)}`);
}
