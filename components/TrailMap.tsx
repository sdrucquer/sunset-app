"use client";

import "leaflet/dist/leaflet.css";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { distance } from "@/lib/geo";

/** The trail on a real map. Where the person is stays on their phone: it's drawn here and never sent. */
export default function TrailMap({ line }: { line: [number, number][] }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const dot = useRef<CircleMarker | null>(null);
  const watch = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [following, setFollowing] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    let gone = false;
    import("leaflet").then((l) => {
      if (gone || !box.current || map.current) return;
      L.current = l;
      const m = l.map(box.current, { zoomControl: false });
      map.current = m;
      m.attributionControl.setPrefix(false);
      l.control.zoom({ position: "bottomright" }).addTo(m);
      l.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
      // Dark under gold, so the line shows on any map color.
      l.polyline(line, { color: "#17111F", weight: 9, opacity: 0.9, interactive: false }).addTo(m);
      const path = l.polyline(line, { color: "#FFC56B", weight: 5, interactive: false }).addTo(m);
      const mark = (p: [number, number], html: string, width: number) => l.marker(p, { interactive: false, icon: l.divIcon({ className: "pinned", html, iconSize: [width, 26] }) }).addTo(m);
      mark(line[0], "P", 28);
      mark(line[line.length - 1], "Overlook", 74);
      m.fitBounds(path.getBounds(), { paddingTopLeft: [44, 74], paddingBottomRight: [44, 44] });
      setReady(true);
    }).catch(() => setNote("The map couldn't load. The steps below still work."));
    return () => {
      gone = true;
      if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      map.current?.remove();
      map.current = null;
      dot.current = null;
    };
  }, [line]);

  function stop() {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    dot.current?.remove();
    dot.current = null;
    setFollowing(false);
  }

  function follow() {
    if (following) {
      setNote("");
      return stop();
    }
    if (!navigator.geolocation) return setNote("This browser can't share a location. The steps below still work.");
    setFollowing(true);
    setNote("Finding you…");
    let first = true;
    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!map.current || !L.current) return;
        const at: [number, number] = [coords.latitude, coords.longitude];
        const away = Math.min(...line.map(([lat, lon]) => distance({ lat, lon }, { lat: at[0], lon: at[1] })));
        if (dot.current) dot.current.setLatLng(at);
        else dot.current = L.current.circleMarker(at, { radius: 8, color: "#FFFFFF", weight: 3, fillColor: "#2F7BFF", fillOpacity: 1, interactive: false }).addTo(map.current);
        if (away > 2000) return setNote("You're not near this trail yet. The blue dot will show here once you are.");
        setNote("The blue dot is you. It can be off by a few steps, more under trees.");
        if (first) map.current.panTo(at);
        first = false;
      },
      (e) => {
        // A lost signal comes back by itself; a "no" doesn't.
        if (e.code !== e.PERMISSION_DENIED) return setNote("Can't find you right now. Still trying.");
        stop();
        setNote("Your phone isn't sharing your location with this app. The steps below still work.");
      },
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
  }

  return (
    <>
      <div className="trailmap">
        <div ref={box} style={{ position: "absolute", inset: 0 }} role="img" aria-label="Map of the trail from the parking lot to the overlook" />
        {ready && <button type="button" className="mapbtn" aria-pressed={following} onClick={follow}>{following ? "Hide me" : "Show where I am"}</button>}
      </div>
      {note && <p className="note" role="status" style={{ padding: "10px 24px 0" }}>{note}</p>}
    </>
  );
}
