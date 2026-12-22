import type { Metadata } from "next";
import Welcome from "@/components/Welcome";
import { cleanName } from "@/lib/share";

type Query = { from?: string };

// Shared links land here, so this page carries the app's picture.
export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }): Promise<Metadata> {
  const name = cleanName((await searchParams).from);
  const title = name ? `${name} wants to catch a sunset with you` : "Know when to leave for the sunset";
  const description = "Tells you when the sky is worth it, picks a spot nearby, and gives you one number: when to leave.";
  const images = [{ url: "/share/card", width: 1200, height: 630 }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images: ["/share/card"] } };
}

export default async function WelcomePage({ searchParams }: { searchParams: Promise<Query> }) {
  return <Welcome from={cleanName((await searchParams).from)} />;
}
