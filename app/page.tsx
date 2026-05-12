"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Hud from "@/components/Hud";
import { useLocations } from "@/lib/useLocations";
import type { McDonaldsLocation } from "@/lib/types";

// Outer next/dynamic keeps the Globe tree out of SSR entirely.
// The inner Globe component also lazy-imports react-globe.gl in an effect
// so the three.js bundle is only requested on the client.
const Globe = dynamic(() => import("@/components/Globe"), { ssr: false });

type FocusTarget = { lat: number; lng: number; altitude?: number; nonce: number };

export default function HomePage() {
  const { data, loading, error } = useLocations();
  const [hovered, setHovered] = useState<McDonaldsLocation | null>(null);
  const [selected, setSelected] = useState<McDonaldsLocation | null>(null);
  const [focus, setFocus] = useState<FocusTarget | null>(null);

  const handleSelect = useCallback((loc: McDonaldsLocation | null) => {
    setSelected(loc);
    if (loc) {
      // Nonce forces a new focus even if the user re-selects the same point.
      setFocus({ lat: loc.lat, lng: loc.lng, altitude: 0.9, nonce: Date.now() });
    }
  }, []);

  return (
    <main className="relative z-10 h-[100dvh] w-screen overflow-hidden">
      <div className="absolute inset-0">
        <Globe
          locations={data?.locations ?? []}
          highlightId={selected?.id ?? hovered?.id ?? null}
          onHover={setHovered}
          onSelect={handleSelect}
          focus={focus}
        />
      </div>
      <Hud
        data={data}
        loading={loading}
        error={error}
        hovered={hovered}
        selected={selected}
        onSelect={handleSelect}
      />
    </main>
  );
}
