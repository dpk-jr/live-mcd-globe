"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Hud from "@/components/Hud";
import { useLocations } from "@/lib/useLocations";
import type { McDonaldsLocation } from "@/lib/types";

// Load the heavy Globe component on the client only.
const Globe = dynamic(() => import("@/components/Globe"), { ssr: false });

export default function HomePage() {
  const { data, loading, error } = useLocations();
  const [hovered, setHovered] = useState<McDonaldsLocation | null>(null);
  const [selected, setSelected] = useState<McDonaldsLocation | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number; altitude?: number } | null>(null);

  const handleSelect = useCallback((loc: McDonaldsLocation | null) => {
    setSelected(loc);
    if (loc) setFocus({ lat: loc.lat, lng: loc.lng, altitude: 0.9 });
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
