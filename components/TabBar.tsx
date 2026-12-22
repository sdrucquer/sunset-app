import Link from "next/link";
import InstallBar from "./InstallBar";

const ICONS = {
  spots: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </>
  ),
  next: <path d="M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0M12 5v2.5M4.8 9.3l1.8 1.6M19.2 9.3l-1.8 1.6M7 20.5h10" />,
  you: (
    <>
      <circle cx="12" cy="8.5" r="3.7" />
      <path d="M4.5 20c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3" />
    </>
  ),
};

const TABS = [
  { key: "spots", href: "/spots", label: "Spots" },
  { key: "next", href: "/", label: "Next" },
  { key: "you", href: "/you", label: "You" },
] as const;

export default function TabBar({ active }: { active: "spots" | "next" | "you" }) {
  return (
    <>
    <InstallBar />
    <nav className="tabbar" aria-label="Main">
      {TABS.map((t) => (
        <Link key={t.key} href={t.href} aria-current={t.key === active ? "page" : undefined} className={t.key === active ? "on" : ""}>
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[t.key]}
          </svg>
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
    </>
  );
}
