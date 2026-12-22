import data from "./candidates.json";
import type { Spot } from "./spots";

/** A place we found and screened, waiting for a yes or no on the review page. */
export type Candidate = { spot: Spot; verdict: "strong" | "maybe" | "skip"; why: string; people?: string; sources: { label: string; url: string }[] };
export const CANDIDATES = data as unknown as Candidate[];
