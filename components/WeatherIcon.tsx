import type { SkyIcon } from "@/lib/forecast";

const CLOUD = "M7.5 18.5h9.2a3.8 3.8 0 0 0 .6-7.5 5.4 5.4 0 0 0-10.4-1A4.3 4.3 0 0 0 7.5 18.5z";
const HIGH_CLOUD = "M7.5 14.5h9.2a3.6 3.6 0 0 0 .6-7.1A5.2 5.2 0 0 0 7.2 6.5a4 4 0 0 0 .3 8z";

export default function WeatherIcon({ icon, label, size = 26 }: { icon: SkyIcon; label: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={label} fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {icon === "clear" && <><circle cx="12" cy="12" r="4.2" fill="#FFC56B" /><path d="M12 3.2v1.9M12 18.9v1.9M3.2 12h1.9M18.9 12h1.9M5.8 5.8l1.3 1.3M16.9 16.9l1.3 1.3M18.2 5.8l-1.3 1.3M7.1 16.9l-1.3 1.3" stroke="#FFC56B" /></>}
      {icon === "partly" && <><circle cx="15.8" cy="7.8" r="3.6" fill="#FFC56B" /><path d={CLOUD} fill="#C9B8CF" /></>}
      {icon === "cloudy" && <path d={CLOUD} fill="#A894B0" />}
      {icon === "fog" && <path d="M4 9h16M6 13h12M4 17h16" stroke="#C9B8CF" />}
      {icon === "rain" && <><path d={HIGH_CLOUD} fill="#A894B0" /><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" stroke="#8FB8E8" /></>}
      {icon === "snow" && <><path d={HIGH_CLOUD} fill="#A894B0" /><path d="M8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01" stroke="#FFF4E6" strokeWidth="2.4" /></>}
      {icon === "storm" && <><path d={HIGH_CLOUD} fill="#A894B0" /><path d="M12.5 15l-2.5 3.5h3.5L11 22" stroke="#FFC56B" /></>}
    </svg>
  );
}
