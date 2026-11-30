import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER, hasCoord } from '../../utils/geo';

// A CSS/SVG pin: Leaflet's default PNG marker icons break under bundlers, this needs no image files.
const pinIcon = L.divIcon({
  className: '',
  iconSize: [32, 40],
  iconAnchor: [16, 38],
  html: '<svg width="32" height="40" viewBox="0 0 32 40" aria-hidden="true"><path d="M16 1C8 1 2 7 2 15c0 10 14 24 14 24s14-14 14-24C30 7 24 1 16 1z" fill="#FFD100" stroke="#0B0B0C" stroke-width="2"/><circle cx="16" cy="15" r="5" fill="#0B0B0C"/></svg>',
});

/**
 * OpenStreetMap map with one draggable pin (and the shop's delivery radius when the owner has set one).
 * Loaded lazily by LocationPicker so Leaflet never weighs down the first page load.
 */
export default function MapCanvas({ position, shop, onPick }) {
  const el = useRef(null);
  const ref = useRef({});
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    const start = hasCoord(position) ? [Number(position.lat), Number(position.lng)] : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];
    const map = L.map(el.current, { center: start, zoom: hasCoord(position) ? 16 : 13, scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);
    const marker = L.marker(start, { draggable: true, icon: pinIcon, keyboard: true, title: 'Delivery pin' });
    marker.on('dragend', () => { const p = marker.getLatLng(); pick.current(p.lat, p.lng); });
    map.on('click', (e) => pick.current(e.latlng.lat, e.latlng.lng));
    if (hasCoord(position)) marker.addTo(map);
    ref.current = { map, marker, shopLayer: null };
    return () => { map.remove(); ref.current = {}; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once; later changes are synced below
  }, []);

  useEffect(() => {
    const { map, marker } = ref.current;
    if (!map) return;
    if (hasCoord(position)) {
      const ll = [Number(position.lat), Number(position.lng)];
      marker.setLatLng(ll);
      if (!map.hasLayer(marker)) marker.addTo(map);
      map.setView(ll, Math.max(map.getZoom(), 15));
    } else if (map.hasLayer(marker)) {
      marker.remove();
    }
  }, [position?.lat, position?.lng]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cur = ref.current;
    if (!cur.map) return;
    cur.shopLayer?.remove();
    cur.shopLayer = null;
    if (shop && Number.isFinite(shop.lat) && Number.isFinite(shop.lng)) {
      const group = L.featureGroup([L.circleMarker([shop.lat, shop.lng], { radius: 6, color: '#0B0B0C', fillColor: '#0B0B0C', fillOpacity: 1 }).bindTooltip('Our shop')]);
      if (Number.isFinite(shop.radiusKm)) group.addLayer(L.circle([shop.lat, shop.lng], { radius: shop.radiusKm * 1000, color: '#0B0B0C', weight: 1.5, dashArray: '6 6', fillColor: '#FFD100', fillOpacity: 0.08 }));
      group.addTo(cur.map);
      cur.shopLayer = group;
    }
  }, [shop?.lat, shop?.lng, shop?.radiusKm]);   // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="h-64 w-full overflow-hidden rounded-3xl border border-line bg-ink/5 shadow-card" role="application" aria-label="Map: tap or drag the pin to your delivery spot" />;
}
