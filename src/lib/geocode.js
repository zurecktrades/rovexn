import { supabase } from './supabase';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

export function normalizeCacheKey(text) {
  return (text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export async function resolveLocation(query) {
  const cleaned = (query || '').trim();
  if (!cleaned) return null;

  const key = normalizeCacheKey(cleaned);

  // 1. Check Supabase cache (exact or zone prefix)
  const { data: cached } = await supabase
    .from('geocoded_locations')
    .select('label, lat, lng')
    .eq('cache_key', key)
    .maybeSingle();

  if (cached) return cached;

  if (!MAPBOX_TOKEN) return null;

  // 2. Fetch from Mapbox Geocoding (US-biased)
  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(cleaned)}.json`);
  url.searchParams.set('access_token', MAPBOX_TOKEN);
  url.searchParams.set('country', 'US');
  url.searchParams.set('limit', '1');

  const res = await fetch(url.toString());
  if (!res.ok) return null;

  const json = await res.json();
  const feature = json.features?.[0];
  if (!feature?.center) return null;

  const [lng, lat] = feature.center;
  const record = {
    cache_key: key,
    label: feature.place_name || cleaned,
    lat,
    lng,
  };

  // 3. Persist to cache so future lookups are free
  await supabase.from('geocoded_locations').upsert(record, { onConflict: 'cache_key' });

  return { label: record.label, lat, lng };
}

export async function searchAddressSuggestions(query, signal) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 4 || !MAPBOX_TOKEN) return [];

  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(trimmed)}.json`);
  url.searchParams.set('access_token', MAPBOX_TOKEN);
  url.searchParams.set('country', 'US');
  url.searchParams.set('types', 'address,place,postcode');
  url.searchParams.set('autocomplete', 'true');
  url.searchParams.set('limit', '5');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return [];

  const json = await res.json();
  return (json.features || []).map((f) => ({
    id: f.id,
    label: f.place_name,
    lng: f.center[0],
    lat: f.center[1],
  }));
}
