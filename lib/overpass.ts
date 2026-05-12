import type { McDonaldsLocation } from "./types";

/**
 * Overpass QL query to find every OSM node/way/relation tagged as a McDonald's
 * restaurant. We use the `brand:wikidata=Q38076` filter (McDonald's Wikidata ID)
 * as the most reliable signal, plus a fallback `name~"McDonald's"` match.
 */
const OVERPASS_QL = `
[out:json][timeout:50];
(
  nwr["amenity"="fast_food"]["brand:wikidata"="Q38076"];
  nwr["amenity"="fast_food"]["brand"~"McDonald",i];
);
out center tags 40000;
`;

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type OverpassResponse = {
  elements: OverpassElement[];
};

export async function fetchOverpassLocations(endpoint: string, signal?: AbortSignal): Promise<McDonaldsLocation[]> {
  const body = new URLSearchParams({ data: OVERPASS_QL }).toString();
  const res = await fetch(endpoint, {
    method: "POST",
    body,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "live-mcd-globe/0.1 (+https://github.com/dpk-jr/live-mcd-globe)",
    },
    signal,
    // Edge cache: the caller handles outer caching.
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Overpass responded ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as OverpassResponse;
  const seen = new Set<string>();
  const locations: McDonaldsLocation[] = [];

  for (const el of json.elements ?? []) {
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat !== "number" || typeof lng !== "number") continue;

    const id = `${el.type}/${el.id}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const tags = el.tags ?? {};
    const name = tags.name || tags["brand"] || "McDonald's";
    const city = tags["addr:city"] || tags["addr:suburb"] || tags["addr:town"];
    const country = tags["addr:country"];

    locations.push({
      id,
      lat,
      lng,
      name,
      city,
      country,
      countryCode: inferCountryCodeFromTags(tags),
    });
  }

  return locations;
}

function inferCountryCodeFromTags(tags: Record<string, string>): string | undefined {
  const code = tags["addr:country"] || tags["ISO3166-1"];
  if (code && /^[A-Za-z]{2}$/.test(code)) return code.toUpperCase();
  return undefined;
}
