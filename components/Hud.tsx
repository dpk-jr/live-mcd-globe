"use client";

import { useMemo, useState } from "react";
import type { McDonaldsLocation, McDonaldsResponse } from "@/lib/types";

type Props = {
  data: McDonaldsResponse | null;
  loading: boolean;
  error: string | null;
  hovered: McDonaldsLocation | null;
  selected: McDonaldsLocation | null;
  onSelect: (loc: McDonaldsLocation) => void;
};

export default function Hud({ data, loading, error, hovered, selected, onSelect }: Props) {
  const [query, setQuery] = useState("");

  const { countryCount, topCountries, filtered } = useMemo(() => {
    const locs = data?.locations ?? [];
    const counts = new Map<string, number>();
    for (const l of locs) {
      const key = l.country || l.countryCode || "Unknown";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const q = query.trim().toLowerCase();
    const matches = q
      ? locs.filter((l) => {
          return (
            l.name.toLowerCase().includes(q) ||
            (l.city ?? "").toLowerCase().includes(q) ||
            (l.country ?? "").toLowerCase().includes(q) ||
            (l.countryCode ?? "").toLowerCase().includes(q)
          );
        })
      : [];

    return {
      countryCount: counts.size,
      topCountries: top,
      filtered: matches.slice(0, 50),
    };
  }, [data, query]);

  const total = data?.count ?? 0;
  const source = data?.source;

  return (
    <>
      {/* Header */}
      <header className="pointer-events-auto fixed left-0 right-0 top-0 z-20 flex items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-3">
          <Logo />
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-mcd-yellow/80">
              Live McDonald&apos;s Globe
            </div>
            <h1 className="text-lg font-semibold leading-tight sm:text-xl">
              Every Golden Arches, in 3D
            </h1>
          </div>
        </div>
        <SourceBadge source={source} loading={loading} error={error} fetchedAt={data?.fetchedAt} />
      </header>

      {/* Left panel: stats + search */}
      <aside className="pointer-events-auto fixed left-3 top-24 z-20 w-[min(92vw,320px)] sm:left-6 sm:top-28">
        <div className="hud-panel rounded-2xl p-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Locations" value={total.toLocaleString()} accent />
            <Stat label="Countries / Regions" value={countryCount.toLocaleString()} />
          </div>
          <div className="mt-4">
            <label className="mb-1 block text-[11px] uppercase tracking-widest text-white/50">
              Search
            </label>
            <input
              className="hud-input w-full rounded-lg px-3 py-2 text-sm"
              placeholder="City, country, or name…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {query && (
            <div className="hud-scroll mt-3 max-h-64 overflow-y-auto rounded-lg border border-white/5 bg-black/30">
              {filtered.length === 0 ? (
                <div className="p-3 text-xs text-white/60">No matches.</div>
              ) : (
                <ul className="divide-y divide-white/5">
                  {filtered.map((l) => (
                    <li key={l.id}>
                      <button
                        onClick={() => onSelect(l)}
                        className="block w-full px-3 py-2 text-left text-xs hover:bg-mcd-yellow/10"
                      >
                        <div className="text-white">{l.name}</div>
                        <div className="text-white/55">
                          {[l.city, l.country].filter(Boolean).join(", ") ||
                            `${l.lat.toFixed(2)}, ${l.lng.toFixed(2)}`}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {!query && topCountries.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 text-[11px] uppercase tracking-widest text-white/50">
                Top countries
              </div>
              <ul className="space-y-1.5">
                {topCountries.map(([name, count]) => (
                  <li key={name} className="flex items-center justify-between text-xs">
                    <span className="truncate text-white/85">{name}</span>
                    <span className="font-mono text-mcd-yellow/90">{count.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>

      {/* Bottom-right: hovered/selected info */}
      <aside className="pointer-events-none fixed bottom-3 right-3 z-20 w-[min(92vw,340px)] sm:bottom-6 sm:right-6">
        <InfoCard hovered={hovered} selected={selected} />
      </aside>

      {/* Footer / legend */}
      <footer className="pointer-events-auto fixed bottom-3 left-3 z-20 sm:bottom-6 sm:left-6">
        <div className="hud-panel flex items-center gap-3 rounded-full px-4 py-2 text-xs text-white/80">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-mcd-yellow shadow-[0_0_10px_#FFC72C]" />
          <span>
            Data:{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              className="underline decoration-mcd-yellow/50 underline-offset-2 hover:text-white"
              target="_blank"
              rel="noopener noreferrer"
            >
              © OpenStreetMap contributors
            </a>
          </span>
        </div>
      </footer>

      {loading && <LoadingOverlay />}
      {error && <ErrorToast message={error} />}
    </>
  );
}

function Logo() {
  return (
    <div className="relative">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mcd-red shadow-glow">
        <span className="font-display text-2xl font-black leading-none text-mcd-yellow">M</span>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg bg-black/30 p-3">
      <div className="text-[10px] uppercase tracking-widest text-white/50">{label}</div>
      <div
        className={`mt-1 font-mono text-xl ${accent ? "text-mcd-yellow" : "text-white"}`}
        style={accent ? { textShadow: "0 0 14px rgba(255,199,44,0.35)" } : undefined}
      >
        {value}
      </div>
    </div>
  );
}

function SourceBadge({
  source,
  loading,
  error,
  fetchedAt,
}: {
  source?: "overpass" | "fallback";
  loading: boolean;
  error: string | null;
  fetchedAt?: string;
}) {
  const label = error
    ? "Error"
    : loading
      ? "Loading…"
      : source === "overpass"
        ? "Live · OpenStreetMap"
        : source === "fallback"
          ? "Fallback dataset"
          : "Idle";

  const dotClass = error
    ? "bg-mcd-red"
    : loading
      ? "bg-white/60 animate-pulse"
      : source === "overpass"
        ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
        : "bg-mcd-yellow";

  return (
    <div className="hud-panel hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs sm:flex">
      <span className={`inline-block h-2 w-2 rounded-full ${dotClass}`} />
      <span className="text-white/85">{label}</span>
      {fetchedAt && !loading && !error && (
        <span className="text-white/40">· {formatTime(fetchedAt)}</span>
      )}
    </div>
  );
}

function InfoCard({
  hovered,
  selected,
}: {
  hovered: McDonaldsLocation | null;
  selected: McDonaldsLocation | null;
}) {
  const loc = selected || hovered;
  if (!loc) return null;
  const place = [loc.city, loc.country].filter(Boolean).join(", ");
  const osmUrl = `https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=18/${loc.lat}/${loc.lng}`;
  return (
    <div className="hud-panel pointer-events-auto rounded-2xl p-4">
      <div className="text-[10px] uppercase tracking-widest text-white/50">
        {selected ? "Selected" : "Hovering"}
      </div>
      <div className="mt-1 text-base font-semibold text-mcd-yellow">{loc.name}</div>
      {place && <div className="text-sm text-white/80">{place}</div>}
      <div className="mt-2 font-mono text-[11px] text-white/50">
        {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
      </div>
      <div className="mt-3 flex gap-2">
        <a
          href={osmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-mcd-yellow/50 px-2.5 py-1 text-xs text-mcd-yellow hover:bg-mcd-yellow/10"
        >
          View on OSM
        </a>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-white/20 px-2.5 py-1 text-xs text-white/85 hover:bg-white/10"
        >
          Google Maps
        </a>
      </div>
    </div>
  );
}

function LoadingOverlay() {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
      <div className="hud-panel pointer-events-auto flex items-center gap-3 rounded-full px-5 py-3">
        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-mcd-yellow" />
        <span className="text-sm text-white/85">Querying live OpenStreetMap data…</span>
      </div>
    </div>
  );
}

function ErrorToast({ message }: { message: string }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
      <div className="hud-panel pointer-events-auto max-w-sm rounded-xl border-mcd-red/60 p-3 text-xs text-white/90">
        <div className="font-semibold text-mcd-red">Could not load live data</div>
        <div className="mt-1 text-white/70">{message}</div>
      </div>
    </div>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}
