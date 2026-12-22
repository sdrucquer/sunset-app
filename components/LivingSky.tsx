"use client";

import { useEffect, useRef, useState } from "react";
import { bands, LAND, skyNow, W } from "@/lib/nightSky";

const TOPS = [0, 0.52, 0.63, 0.72, 0.8, 0.86, 0.91];
const SWEEP = 2.5 * 3600000;
// The dark patches you can pick out by eye: Imbrium, Serenitatis, Tranquillitatis, Crisium, Procellarum, Nubium, Fecunditatis.
const SEAS = [[-5, -8, 5], [4, -7, 3.4], [7, -2, 3.8], [12.5, -5, 2], [-11, -1, 4.4], [-4, 7, 3.6], [11, 3, 2.6]];
const R = 17;

/** The sky as it is right now from about where you are: sun height, moon phase and tilt, stars and constellations. */
export default function LivingSky({ height, now, lat, lon }: { height: number; now: string; lat: number; lon: number }) {
  const [at, setAt] = useState(() => new Date(now).getTime());
  const frame = useRef(0);
  // Drawn at the real size of the space, so nothing is cropped on wide phones or behind the clock.
  const box = useRef<SVGSVGElement>(null);
  const [[w, h], setSize] = useState([W, height]);
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const look = new ResizeObserver(() => el.clientWidth && setSize([el.clientWidth, el.clientHeight]));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  useEffect(() => {
    const tick = () => setAt(Date.now());
    let first = true;
    try {
      first = !sessionStorage.getItem("sky-swept");
      sessionStorage.setItem("sky-swept", "1");
    } catch {}
    if (first && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // On opening, run the last couple of hours past in a moment, and settle on now.
      let start = 0;
      const step = (t: number) => {
        start ||= t;
        const k = Math.min(1, (t - start) / 1900);
        setAt(Date.now() - SWEEP * (1 - k) ** 3);
        if (k < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    } else tick();
    const id = setInterval(tick, 30000);
    const seen = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", seen);
    return () => {
      cancelAnimationFrame(frame.current);
      clearInterval(id);
      document.removeEventListener("visibilitychange", seen);
    };
  }, []);

  const s = skyNow(new Date(at), lat, lon);
  const colours = bands(s.sun, s.rising);
  const land = h - 52;
  const moon = s.moon;
  // Lit from the top, then turned to match the sky.
  const bulge = moon ? R * (1 - 2 * moon.lit) : 0;
  const lit = `M${-R} 0A${R} ${R} 0 0 1 ${R} 0A${R} ${Math.abs(bulge).toFixed(2)} 0 0 ${bulge > 0 ? 0 : 1} ${-R} 0Z`;
  return (
    <>
      <svg ref={box} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={`The sky right now${s.caption ? `: ${s.caption}` : ""}`}>
        {colours.map((c, i) => <rect key={i} x="0" y={Math.round(TOPS[i] * h)} width={w} height={h} fill={c} />)}
        <g transform={`translate(${w - W} ${land - LAND})`}>
          {s.dark > 0 && (
            <g opacity={s.dark.toFixed(2)} stroke="#FFF4E6" strokeLinecap="round" fill="none">
              <linearGradient id="quiet"><stop offset="0.45" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.8" stopColor="#fff" /></linearGradient>
              <mask id="behind-words" maskUnits="userSpaceOnUse" x="-70" y="-90" width={W + 70} height={h + 90}><rect x="-70" y="-90" width={W + 70} height={h + 90} fill="url(#quiet)" stroke="none" /></mask>
              <path d={s.lines} stroke="#C9B8F0" strokeWidth="0.9" opacity="0.5" mask="url(#behind-words)" />
              <path d={s.stars[0]} strokeWidth="1.3" opacity="0.6" />
              <path className="twinkle" d={s.stars[1]} strokeWidth="2.1" opacity="0.9" />
              <path d={s.stars[2]} strokeWidth="3.4" />
            </g>
          )}
          {moon && (
            <g transform={`translate(${moon.x.toFixed(1)} ${moon.y.toFixed(1)})`}>
              <circle r={R + 9} fill="#FFF0CF" opacity={(0.1 * moon.lit).toFixed(3)} />
              <circle r={R} fill="#2b2447" />
              <clipPath id="moon-lit"><path d={lit} transform={`rotate(${moon.tilt.toFixed(1)})`} /></clipPath>
              <g clipPath="url(#moon-lit)">
                <circle r={R} fill="#FFF0CF" />
                <g transform={`rotate(${moon.north.toFixed(1)})`} fill="#DCC9AE">{SEAS.map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} />)}</g>
              </g>
            </g>
          )}
        </g>
        {s.sun > -4 && <circle cx={w - 48} cy={(land + 8 - s.climb * (LAND - 94) - s.sun * (s.climb ? 0 : 6)).toFixed(1)} r="22" fill="#FFF0CF" />}
        <g transform={`scale(${(w / W).toFixed(4)} 1)`}>
        <path d={`M0 ${h - 34} L52 ${h - 52} L112 ${h - 40} L170 ${h - 64} L226 ${h - 46} L280 ${h - 60} L336 ${h - 42} L390 ${h - 56} L390 ${h} L0 ${h}Z`} fill={s.dark > 0.5 ? "#1f1733" : "#3A2350"} />
        <path d={`M0 ${h - 10} L70 ${h - 28} L130 ${h - 16} L196 ${h - 36} L250 ${h - 20} L312 ${h - 32} L390 ${h - 14} L390 ${h} L0 ${h}Z`} fill="#17111F" />
        </g>
      </svg>
      {s.caption && <span className="skycap">{s.caption}</span>}
    </>
  );
}
