import BackLink from "@/components/BackLink";
import { FeedbackForm } from "@/components/NoteForms";

export default function Page() {
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href="/" label="Back to tonight" />
      <FeedbackForm />
    </main>
  );
}
