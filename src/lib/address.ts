import "server-only";

/**
 * Address type-ahead. Free by default: Photon (OpenStreetMap data, run by Komoot), no key needed.
 * Once GOOGLE_PLACES_API_KEY is set, it switches to Google Places (New) Autocomplete on its own.
 */
export type AddressSuggestion = { id: string; label: string; lat: number | null; lng: number | null; town: string | null };

const UA = "ReadUpstream/1.0 (+https://readupstream.org)";

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    town?: string;
    village?: string;
    district?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
  };
};

const STATES: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT", Delaware: "DE",
  "District of Columbia": "DC", Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA",
  Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD", Massachusetts: "MA", Michigan: "MI", Minnesota: "MN",
  Mississippi: "MS", Missouri: "MO", Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ",
  "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR",
  Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT",
  Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY",
};

/** "45 N Main St, Provo, UT 84601" from a Photon result. Exported for tests. */
export function fromPhoton(f: PhotonFeature): AddressSuggestion | null {
  const p = f.properties ?? {};
  const [lng, lat] = f.geometry?.coordinates ?? [];
  const town = p.city ?? p.town ?? p.village ?? p.district ?? null;
  const street = p.street ? [p.housenumber, p.street].filter(Boolean).join(" ") : null;
  const state = p.state ? STATES[p.state] ?? p.state : null;
  const place = p.name && p.name !== p.street ? p.name : null;
  const line1 = [place, street].filter(Boolean).join(", ");
  if (!line1) return null;
  const tail = [town, [state, p.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return {
    id: `${p.osm_type ?? "x"}${p.osm_id ?? Math.random()}`,
    label: [line1, tail].filter(Boolean).join(", "),
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    town,
  };
}

async function photon(q: string): Promise<AddressSuggestion[]> {
  // Bias toward the middle of the US; most clubs are here.
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en&lat=39.5&lon=-98.35`;
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(4000) });
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();
  return (data.features ?? [])
    .filter((f) => !f.properties?.countrycode || f.properties.countrycode === "US")
    .map(fromPhoton)
    .filter((s): s is AddressSuggestion => !!s && !seen.has(s.label) && !!seen.add(s.label))
    .slice(0, 5);
}

async function google(q: string, session: string, key: string): Promise<AddressSuggestion[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
    body: JSON.stringify({ input: q, includedRegionCodes: ["us"], sessionToken: session || undefined }),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { suggestions?: { placePrediction?: { placeId: string; text?: { text?: string } } }[] };
  return (data.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is { placeId: string; text?: { text?: string } } => !!p?.text?.text)
    .slice(0, 5)
    .map((p) => ({ id: `g:${p.placeId}`, label: p.text!.text!.replace(/, USA$/, ""), lat: null, lng: null, town: null }));
}

export async function suggestAddresses(q: string, session = ""): Promise<AddressSuggestion[]> {
  const query = q.trim().slice(0, 200);
  if (query.length < 3) return [];
  const key = process.env.GOOGLE_PLACES_API_KEY;
  try {
    return key ? await google(query, session, key) : await photon(query);
  } catch (e) {
    console.error("address", e);
    return [];
  }
}

/** Google suggestions come without coordinates; this fills them in once one is picked. */
export async function placeDetails(placeId: string, session = ""): Promise<AddressSuggestion | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key || !/^[\w-]{10,300}$/.test(placeId)) return null;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}${session ? `?sessionToken=${encodeURIComponent(session)}` : ""}`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "formattedAddress,location,addressComponents" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const p = (await res.json()) as {
      formattedAddress?: string;
      location?: { latitude: number; longitude: number };
      addressComponents?: { longText: string; types: string[] }[];
    };
    const town = p.addressComponents?.find((c) => c.types.includes("locality"))?.longText ?? null;
    return {
      id: `g:${placeId}`,
      label: (p.formattedAddress ?? "").replace(/, USA$/, ""),
      lat: p.location?.latitude ?? null,
      lng: p.location?.longitude ?? null,
      town,
    };
  } catch (e) {
    console.error("place details", e);
    return null;
  }
}

/** A rough map point for a town like "Sundance, Utah" (for read-a-thon dots). Null if not found or too slow. */
export async function townPoint(town: string): Promise<{ lat: number; lng: number } | null> {
  if (town.trim().length < 2) return null;
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(town)}&limit=5&lang=en&layer=city&layer=locality&layer=district&lat=39.5&lon=-98.35`;
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const f = (data.features ?? []).find((x) => !x.properties?.countrycode || x.properties.countrycode === "US");
    const [lng, lat] = f?.geometry?.coordinates ?? [];
    return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
  } catch {
    return null;
  }
}
