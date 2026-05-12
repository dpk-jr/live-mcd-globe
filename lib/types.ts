export type McDonaldsLocation = {
  id: string;
  lat: number;
  lng: number;
  name: string;
  city?: string;
  country?: string;
  countryCode?: string; // ISO-3166 alpha-2 when available
};

export type McDonaldsResponse = {
  source: "overpass" | "fallback";
  fetchedAt: string; // ISO timestamp
  count: number;
  locations: McDonaldsLocation[];
  note?: string;
};
