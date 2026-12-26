"use client";

import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, TileLayer } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_HOME } from "@/lib/constants";
import type { Pin } from "@/lib/pins";

type Place = Pin & { name: string; where: string };
export type Pins = { view: Pin | null; park: Pin | null };

const STREETS = { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", options: { maxZoom: 19, attribution: "© OpenStreetMap" } };
const SPAIN = { url: "https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}&format=image/jpeg", options: { maxNativeZoom: 19, maxZoom: 19, attribution: "PNOA © IGN, CC BY 4.0" } };
const SATELLITE = { url: "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}", options: { maxNativeZoom: 16, maxZoom: 19, attribution: "USGS" } };

// Move the map until the marker in the middle is right, then set that as the place to stand or to park.
export default function PinMap({ pins, onChange, onNamed }: { pins: Pins; onChange: (p: Pins) => void; onNamed: (name: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const tiles = useRef<TileLayer | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const [ready, setReady] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let gone = false;
    import("leaflet").then((mod) => {
      if (gone || !box.current || map.current) return;
      L.current = mod;
      let start: [number, number] = [DEFAULT_HOME.lat, DEFAULT_HOME.lon];
      try {
        const home = localStorage.getItem("home")?.split(",").map(Number);
        if (home?.length === 2 && home.every(Number.isFinite)) start = [home[0], home[1]];
      } catch {}
      map.current = mod.map(box.current, { zoomControl: false }).setView(start, 11);
      map.current.attributionControl.setPrefix(false);
      mod.control.zoom({ position: "topright" }).addTo(map.current);
      setReady(true);
    });
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current || !L.current) return;
    tiles.current?.remove();
    const t = satellite ? (map.current.getCenter().lng > -30 ? SPAIN : SATELLITE) : STREETS;
    tiles.current = L.current.tileLayer(t.url, t.options).addTo(map.current);
  }, [ready, satellite]);

  useEffect(() => {
    if (!ready || !map.current || !L.current) return;
    const l = L.current;
    const marks = (["view", "park"] as const).flatMap((k) => (pins[k] ? [l.marker([pins[k]!.lat, pins[k]!.lon], { interactive: false, icon: l.divIcon({ className: "pinned", html: k === "view" ? "View" : "P", iconSize: [44, 26] }) }).addTo(map.current!)] : []));
    return () => marks.forEach((m) => m.remove());
  }, [ready, pins]);

  function go(p: Pin, zoom = 16) {
    map.current?.setView([p.lat, p.lon], zoom);
    setPlaces([]);
  }

  async function find() {
    if (!query.trim()) return;
    setBusy(true);
    setNote("");
    setPlaces([]);
    try {
      const res = await fetch(`/api/places?q=${encodeURIComponent(query)}`);
      const data = (await res.json()) as { places?: Place[]; error?: string };
      if (!data.places?.length) setNote(data.error ?? "Couldn't find that.");
      else if (data.places.length === 1) pick(data.places[0]);
      else setPlaces(data.places);
    } catch {
      setNote("No connection. You can still move the map by hand.");
    }
    setBusy(false);
  }

  function pick(p: Place) {
    go(p);
    if (p.where) onNamed(p.name);
    setNote("Now move the map so the marker is exactly right.");
  }

  function here() {
    setNote("");
    if (!navigator.geolocation) return setNote("This browser can't share a location. Search or move the map instead.");
    navigator.geolocation.getCurrentPosition(
      (pos) => go({ lat: pos.coords.latitude, lon: pos.coords.longitude }, 17),
      () => setNote("Couldn't get your location. Search or move the map instead."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function set(which: "view" | "park") {
    if (!map.current) return;
    if (map.current.getZoom() < 14) return setNote("Zoom in closer first, so the pin lands on the right place.");
    const c = map.current.getCenter();
    onChange({ ...pins, [which]: { lat: Math.round(c.lat * 1e6) / 1e6, lon: Math.round(c.lng * 1e6) / 1e6 } });
    setNote(which === "view" ? "Got where to stand. If you know where to park, move the map there next." : "Got where to park.");
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 8 }}>
        <input className="field" type="search" enterKeyHint="search" aria-label="Search for a place or paste a maps link" placeholder="Search, or paste a maps link" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); find(); } }} style={{ flex: 1, minWidth: 0 }} />
        <button type="button" className="btn small" style={{ width: "auto" }} onClick={find} disabled={busy}>{busy ? "…" : "Find"}</button>
      </div>
      {places.length > 0 && (
        <div className="stack" style={{ gap: 6 }} role="group" aria-label="Places found">
          {places.map((p) => (
            <button key={`${p.lat}${p.lon}`} type="button" className="choice" onClick={() => pick(p)} style={{ minHeight: 48, padding: "8px 14px", textAlign: "left", borderRadius: 14, fontSize: 15 }}>{p.name}<span className="note" style={{ display: "block", fontWeight: 400 }}>{p.where}</span></button>
          ))}
        </div>
      )}
      <div className="pinmap">
        <div ref={box} style={{ position: "absolute", inset: 0 }} aria-label="Map. Move it to place the marker" />
        <svg className="aim" width="36" height="46" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 45C10 34 2 27 2 17a16 16 0 0 1 32 0c0 10-8 17-16 28z" fill="#FF7A3D" stroke="#17111F" strokeWidth="2" /><circle cx="18" cy="17" r="6" fill="#17111F" /></svg>
        <button type="button" className="mapbtn" style={{ left: 10 }} onClick={() => setSatellite(!satellite)}>{satellite ? "Street map" : "Satellite"}</button>
        <button type="button" className="mapbtn" style={{ left: 114 }} onClick={here}>I&rsquo;m here now</button>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className={`btn small${pins.view ? " ghost" : ""}`} style={{ flex: 1 }} onClick={() => set("view")}>{pins.view ? "✓ Stand here" : "Stand here"}</button>
        <button type="button" className={`btn small${pins.view && !pins.park ? "" : " ghost"}`} style={{ flex: 1 }} onClick={() => set("park")}>{pins.park ? "✓ Park here" : "Park here"}</button>
      </div>
      {note && <p className="status" role="status">{note}</p>}
    </div>
  );
}
