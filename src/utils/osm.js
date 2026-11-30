// Free OpenStreetMap services (no API key, no billing). Be polite: callers only search when the customer asks.
const NOMINATIM = 'https://nominatim.openstreetmap.org';

async function getJson(url, signal) {
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(`HTTP_${res.status}`);
  return res.json();
}

/** Address text -> up to 5 candidate places in India, biased to the Pondicherry region. */
export async function searchPlaces(query, signal) {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = `${NOMINATIM}/search?format=jsonv2&limit=5&countrycodes=in&accept-language=en`
    + `&viewbox=79.5,12.3,80.1,11.6&q=${encodeURIComponent(q)}`;
  const rows = await getJson(url, signal);
  return rows
    .map((r) => ({ label: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }))
    .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));
}

/** Pin -> readable address (null if unknown). */
export async function reverseGeocode(lat, lng, signal) {
  const url = `${NOMINATIM}/reverse?format=jsonv2&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`;
  const r = await getJson(url, signal);
  return r?.display_name ?? null;
}
