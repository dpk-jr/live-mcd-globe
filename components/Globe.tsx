"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { McDonaldsLocation } from "@/lib/types";

type Props = {
  locations: McDonaldsLocation[];
  highlightId?: string | null;
  onHover?: (loc: McDonaldsLocation | null) => void;
  onSelect?: (loc: McDonaldsLocation | null) => void;
  focus?: { lat: number; lng: number; altitude?: number; nonce?: number } | null;
};

// react-globe.gl touches `window` on import, so we load it from an effect,
// not via next/dynamic. This also guarantees the ref is attached to the real
// component (next/dynamic's wrapper does not always forward refs cleanly).
type GlobeGLComponent = React.ComponentType<Record<string, unknown> & { ref?: React.Ref<unknown> }>;

const EARTH_NIGHT = "https://unpkg.com/three-globe/example/img/earth-night.jpg";
const EARTH_TOPOLOGY = "https://unpkg.com/three-globe/example/img/earth-topology.png";

export default function Globe({ locations, highlightId, onHover, onSelect, focus }: Props) {
  const globeRef = useRef<any>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [GlobeGL, setGlobeGL] = useState<GlobeGLComponent | null>(null);
  const [ready, setReady] = useState(false);

  // Dynamic import so SSR never touches the three.js bundle.
  useEffect(() => {
    let cancelled = false;
    import("react-globe.gl")
      .then((mod) => {
        if (!cancelled) setGlobeGL(() => mod.default as unknown as GlobeGLComponent);
      })
      .catch((err) => console.error("[Globe] failed to load react-globe.gl", err));
    return () => {
      cancelled = true;
    };
  }, []);

  // Track container size for responsive canvas sizing.
  useEffect(() => {
    if (!wrapperRef.current) return;
    const el = wrapperRef.current;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Configure controls once the globe instance is ready.
  useEffect(() => {
    if (!ready) return;
    const g = globeRef.current;
    if (!g) return;
    const controls = g.controls?.();
    if (controls) {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.35;
      controls.enableDamping = true;
      controls.minDistance = 180;
      controls.maxDistance = 600;
    }
    g.pointOfView?.({ lat: 20, lng: 0, altitude: 2.4 }, 0);
  }, [ready]);

  // Fly to focus target when requested.
  useEffect(() => {
    if (!ready || !focus) return;
    const g = globeRef.current;
    if (!g) return;
    g.pointOfView?.({ lat: focus.lat, lng: focus.lng, altitude: focus.altitude ?? 1.2 }, 1200);
    const controls = g.controls?.();
    if (controls) {
      controls.autoRotate = false;
      const t = setTimeout(() => {
        if (globeRef.current?.controls?.()) {
          globeRef.current.controls().autoRotate = true;
        }
      }, 6000);
      return () => clearTimeout(t);
    }
  }, [focus, ready]);

  const pointsData = useMemo(
    () =>
      locations.map((l) => ({
        ...l,
        size: 0.18,
        color: "#FFC72C",
      })),
    [locations]
  );

  return (
    <div ref={wrapperRef} className="relative h-full w-full">
      {GlobeGL && size.width > 0 && size.height > 0 ? (
        <GlobeGL
          ref={globeRef}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl={EARTH_NIGHT}
          bumpImageUrl={EARTH_TOPOLOGY}
          showAtmosphere
          atmosphereColor="#FFC72C"
          atmosphereAltitude={0.22}
          pointsData={pointsData}
          pointLat={(d: any) => d.lat}
          pointLng={(d: any) => d.lng}
          pointColor={(d: any) => (d.id === highlightId ? "#FFFFFF" : "#FFC72C")}
          pointAltitude={(d: any) => (d.id === highlightId ? 0.05 : 0.008)}
          pointRadius={(d: any) => (d.id === highlightId ? 0.45 : 0.22)}
          pointsMerge={false}
          pointLabel={(d: any) => pointLabelHtml(d)}
          onPointHover={(pt: any) => onHover?.(pt ?? null)}
          onPointClick={(pt: any) => {
            if (!pt) return;
            onSelect?.(pt);
            const g = globeRef.current;
            if (g) {
              g.pointOfView?.({ lat: pt.lat, lng: pt.lng, altitude: 0.9 }, 1000);
              const controls = g.controls?.();
              if (controls) controls.autoRotate = false;
            }
          }}
          onGlobeReady={() => setReady(true)}
        />
      ) : null}
    </div>
  );
}

function pointLabelHtml(d: McDonaldsLocation) {
  const place = [d.city, d.country].filter(Boolean).join(", ");
  return `
    <div style="
      font-family: ui-sans-serif, system-ui, sans-serif;
      background: rgba(10, 12, 30, 0.92);
      color: #fff;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid rgba(255,199,44,0.45);
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
      font-size: 12px;
      max-width: 240px;
    ">
      <div style="color:#FFC72C;font-weight:600;margin-bottom:2px;">${escape(d.name)}</div>
      ${place ? `<div style="opacity:0.85;">${escape(place)}</div>` : ""}
      <div style="opacity:0.55;margin-top:4px;font-size:10px;">${d.lat.toFixed(3)}, ${d.lng.toFixed(3)}</div>
    </div>`;
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}
