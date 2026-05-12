import { NextResponse } from "next/server";
import { fetchOverpassLocations } from "@/lib/overpass";
import { FALLBACK_LOCATIONS } from "@/lib/fallback-locations";
import type { McDonaldsResponse } from "@/lib/types";

export const runtime = "nodejs";
// The handler reads `request.url` (for ?fallback=1), so it is inherently
// dynamic. Do not set `revalidate` or `force-static` here — caching is
// handled explicitly via the Cache-Control headers returned below, which
// Vercel's edge respects.

const DEFAULT_OVERPASS = "https://overpass-api.de/api/interpreter";
const MIRRORS = [
  process.env.OVERPASS_URL || DEFAULT_OVERPASS,
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const forceFallback = url.searchParams.get("fallback") === "1";
  const cacheSeconds = Number(process.env.MCD_CACHE_SECONDS || 21600);

  if (forceFallback) {
    return json({
      source: "fallback",
      fetchedAt: new Date().toISOString(),
      count: FALLBACK_LOCATIONS.length,
      locations: FALLBACK_LOCATIONS,
      note: "Served from the bundled fallback dataset (fallback=1 query param).",
    }, cacheSeconds);
  }

  // Try mirrors in sequence with a short per-request timeout so we never
  // block the page for too long — the globe always has a fallback to show.
  for (const endpoint of MIRRORS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25_000);
      const locations = await fetchOverpassLocations(endpoint, controller.signal);
      clearTimeout(timer);

      if (locations.length > 0) {
        return json({
          source: "overpass",
          fetchedAt: new Date().toISOString(),
          count: locations.length,
          locations,
        }, cacheSeconds);
      }
    } catch (err) {
      console.warn(`[api/mcd] Overpass mirror failed: ${endpoint}`, err);
      continue;
    }
  }

  return json({
    source: "fallback",
    fetchedAt: new Date().toISOString(),
    count: FALLBACK_LOCATIONS.length,
    locations: FALLBACK_LOCATIONS,
    note: "Live Overpass API was unavailable; showing curated fallback dataset.",
  }, Math.min(cacheSeconds, 600)); // shorter cache so we retry live sooner
}

function json(payload: McDonaldsResponse, cacheSeconds: number) {
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds}`,
      "CDN-Cache-Control": `public, s-maxage=${cacheSeconds}`,
      "Vercel-CDN-Cache-Control": `public, s-maxage=${cacheSeconds}`,
    },
  });
}
