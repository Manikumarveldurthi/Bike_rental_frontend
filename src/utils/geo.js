export const DEFAULT_CENTER = { lat: 11.9416, lng: 79.8083 };   // Pondicherry; only the initial map view, never a stored value

export const hasCoord = (v) => v?.lat != null && v?.lng != null && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng));

/** Accepts plain {lat,lng} literals or objects exposing lat()/lng() methods. */
export function toLatLng(p) {
  const lat = typeof p.lat === 'function' ? p.lat() : p.lat;
  const lng = typeof p.lng === 'function' ? p.lng() : p.lng;
  return { lat: Number(lat), lng: Number(lng) };
}

/** 6 decimal places (~0.1 m) matches the DECIMAL(10,7) columns and avoids float noise in the database. */
export const round6 = (n) => Math.round(Number(n) * 1e6) / 1e6;

/** Great-circle distance in km (same formula as the server's GeoUtil, so the page predicts the server's decision). */
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Delivery-area verdict from the shop's public settings. restricted=false means the owner set no radius. */
export function deliveryVerdict(pin, info) {
  const lat = Number(info?.deliveryCenterLat);
  const lng = Number(info?.deliveryCenterLng);
  const radius = Number(info?.maxRadiusKm);
  const restricted = info?.deliveryCenterLat != null && info?.deliveryCenterLng != null && info?.maxRadiusKm != null
    && [lat, lng, radius].every(Number.isFinite);
  if (!restricted) return { restricted: false, radius: null, distance: null, inside: true, needsPin: false };
  if (!hasCoord(pin)) return { restricted: true, radius, distance: null, inside: false, needsPin: true };
  const distance = distanceKm({ lat, lng }, { lat: Number(pin.lat), lng: Number(pin.lng) });
  return { restricted: true, radius, distance, inside: distance <= radius, needsPin: false };
}
