import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { deliveryVerdict, hasCoord, round6 } from '../../utils/geo';
import { reverseGeocode, searchPlaces } from '../../utils/osm';

const MapCanvas = lazy(() => import('./MapCanvas'));
const input = 'field';

/** If the map chunk or tiles can't load, the typed address still works. */
class MapBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * Delivery location: type an address, search it on the map, tap/drag the pin, or share GPS.
 * Uses OpenStreetMap, so it works with no API key and no billing account.
 * value = { address, lat, lng }; info = public shop info (for the instant delivery-area check).
 */
export default function LocationPicker({ value, onChange, error, info }) {
  const [note, setNote] = useState('');
  const [gpsBusy, setGpsBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState(null);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  const autoAddress = useRef('');                       // last address we filled in ourselves (safe to overwrite)
  const abort = useRef(null);
  useEffect(() => () => abort.current?.abort(), []);

  const pinned = hasCoord(value);
  const verdict = deliveryVerdict(value, info);
  const shop = verdict.restricted
    ? { lat: Number(info.deliveryCenterLat), lng: Number(info.deliveryCenterLng), radiusKm: verdict.radius }
    : null;

  const setPin = async (lat, lng) => {
    const pin = { lat: round6(lat), lng: round6(lng) };
    latest.current.onChange({ ...latest.current.value, ...pin });
    setResults(null);
    const current = latest.current.value.address?.trim() ?? '';
    if (current && current !== autoAddress.current) return;          // never overwrite what the customer typed
    abort.current?.abort();
    abort.current = new AbortController();
    try {
      const label = await reverseGeocode(pin.lat, pin.lng, abort.current.signal);
      if (label) { autoAddress.current = label; latest.current.onChange({ address: label, ...pin }); }
    } catch { /* offline or rate-limited: the pin is still saved, the customer can type the address */ }
  };

  const find = async () => {
    const q = value.address ?? '';
    if (q.trim().length < 3) { setNote('Type at least 3 letters of the address, hotel or area first.'); return; }
    setSearching(true); setNote(''); setResults(null);
    abort.current?.abort();
    abort.current = new AbortController();
    try {
      const rows = await searchPlaces(q, abort.current.signal);
      if (rows.length === 0) setNote('No match found. Try a landmark or area name, or tap the map to drop a pin.');
      setResults(rows);
    } catch (e) {
      if (e.name !== 'AbortError') setNote('Address search is unavailable right now. Tap the map to drop a pin, or share your location.');
    } finally { setSearching(false); }
  };

  const choose = (r) => {
    autoAddress.current = r.label;
    latest.current.onChange({ address: r.label, lat: round6(r.lat), lng: round6(r.lng) });
    setResults(null); setNote('');
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) { setNote('Your browser cannot share its location.'); return; }
    setGpsBusy(true); setNote('');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setGpsBusy(false); setPin(pos.coords.latitude, pos.coords.longitude); },
      () => { setNote('Could not get your location. Please type the address or drop a pin on the map.'); setGpsBusy(false); },
      { enableHighAccuracy: true, timeout: 10000 });
  };

  return (
    <div className="space-y-2">
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Delivery address</span>
        <div className="flex gap-2">
          <input className={input} value={value.address ?? ''} autoComplete="street-address" placeholder="Hotel, street or area"
            onChange={(e) => onChange({ ...value, address: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } }} />
          <button type="button" onClick={find} disabled={searching}
            className="btn btn-dark btn-sm shrink-0 !rounded-xl">
            <Search size={14} aria-hidden="true" /> {searching ? 'Searching…' : 'Find on map'}
          </button>
        </div>
      </label>

      {results?.length > 0 && (
        <ul className="divide-y divide-black/5 overflow-hidden rounded-xl border border-black/10 bg-white text-sm" aria-label="Matching places">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button type="button" onClick={() => choose(r)} className="block w-full px-3 py-2.5 text-left hover:bg-brand/20">{r.label}</button>
            </li>
          ))}
        </ul>
      )}

      <MapBoundary fallback={<p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">The map could not load. Please type your address and tap “Use my current location”.</p>}>
        <Suspense fallback={<div className="grid h-64 place-items-center rounded-2xl bg-ink/5 text-xs text-ink/50">Loading map…</div>}>
          <MapCanvas position={pinned ? value : null} shop={shop} onPick={setPin} />
        </Suspense>
      </MapBoundary>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button type="button" onClick={useMyLocation} disabled={gpsBusy} className="btn btn-outline btn-sm">
          <LocateFixed size={14} aria-hidden="true" /> {gpsBusy ? 'Locating…' : 'Use my current location'}
        </button>
        {pinned
          ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><MapPin size={14} aria-hidden="true" /> Location pinned</span>
          : <span className="text-ink/50">{verdict.needsPin ? 'Please drop a pin: tap the map or press “Find on map”' : 'Tap the map to drop a pin (helps our rider find you)'}</span>}
      </div>

      {verdict.restricted && pinned && (
        <p role="status" className={`rounded-xl p-3 text-sm font-semibold ${verdict.inside ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
          {verdict.inside
            ? `We deliver here (${verdict.distance.toFixed(1)} km from our shop).`
            : `Outside our delivery area: ${verdict.distance.toFixed(1)} km away, we deliver within ${verdict.radius} km. Choose shop pickup or move the pin.`}
        </p>
      )}
      {note && <p role="status" className="text-xs text-amber-800">{note}</p>}
      <span role="alert" className="block min-h-4 text-xs text-red-600">{error}</span>
    </div>
  );
}
