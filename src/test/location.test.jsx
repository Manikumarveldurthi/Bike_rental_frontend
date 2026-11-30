import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { vi, test, expect } from 'vitest';
import LocationPicker from '../components/booking/LocationPicker';
import { deliveryVerdict, distanceKm, hasCoord, round6, toLatLng } from '../utils/geo';
import * as osm from '../utils/osm';

// The real map needs a browser canvas; here it only reports what it was given and lets the test "tap" it.
vi.mock('../components/booking/MapCanvas', () => ({
  default: ({ position, shop, onPick }) => (
    <div role="application" data-pinned={String(!!position)} data-shop={String(!!shop)}>
      <button onClick={() => onPick(11.9341234567, 79.8309)}>tap map</button>
    </div>
  ),
}));

test('geo helpers accept literals and method-style LatLng, round to 6 dp, detect missing pins', () => {
  expect(toLatLng({ lat: () => 11.5, lng: () => 79.5 })).toEqual({ lat: 11.5, lng: 79.5 });
  expect(toLatLng({ lat: 1, lng: 2 })).toEqual({ lat: 1, lng: 2 });
  expect(round6(11.94161234567)).toBe(11.941612);
  expect(hasCoord({ lat: null, lng: null })).toBe(false);
  expect(hasCoord({ lat: 0, lng: 0 })).toBe(true);          // 0 is a valid coordinate, not "missing"
});

test('distance and delivery-area verdict mirror the server rules', () => {
  expect(distanceKm({ lat: 11.9416, lng: 79.8083 }, { lat: 11.9416, lng: 79.8083 })).toBeCloseTo(0, 5);
  expect(distanceKm({ lat: 11.9416, lng: 79.8083 }, { lat: 12.0053, lng: 79.8106 })).toBeGreaterThan(6);
  const info = { deliveryCenterLat: 11.9416, deliveryCenterLng: 79.8083, maxRadiusKm: 5 };
  expect(deliveryVerdict({ lat: null, lng: null }, info)).toMatchObject({ restricted: true, needsPin: true, inside: false });
  expect(deliveryVerdict({ lat: 11.95, lng: 79.81 }, info)).toMatchObject({ restricted: true, inside: true });
  expect(deliveryVerdict({ lat: 12.2, lng: 79.8 }, info)).toMatchObject({ restricted: true, inside: false });
  expect(deliveryVerdict({ lat: 50, lng: 50 }, {})).toMatchObject({ restricted: false, inside: true, needsPin: false });
});

function Harness({ initial = { address: '', lat: null, lng: null }, info }) {
  const [v, setV] = useState(initial);
  return <><LocationPicker value={v} onChange={setV} info={info} /><output data-testid="state">{JSON.stringify(v)}</output></>;
}
const state = () => JSON.parse(screen.getByTestId('state').textContent);

test('typed address works and the map is offered', async () => {
  render(<Harness />);
  fireEvent.change(screen.getByLabelText(/Delivery address/), { target: { value: '12 Rue Dumas' } });
  expect(state().address).toBe('12 Rue Dumas');
  expect(await screen.findByRole('application')).toBeTruthy();
});

test('tapping the map pins the location and fills an empty address, but never overwrites a typed one', async () => {
  const rev = vi.spyOn(osm, 'reverseGeocode').mockResolvedValue('Promenade Beach, Puducherry');
  const { unmount } = render(<Harness />);
  fireEvent.click(await screen.findByText('tap map'));
  await waitFor(() => expect(state()).toMatchObject({ address: 'Promenade Beach, Puducherry', lat: 11.934123, lng: 79.8309 }));
  unmount();

  render(<Harness initial={{ address: 'Hotel Bleu', lat: null, lng: null }} />);
  fireEvent.click(await screen.findByText('tap map'));
  await waitFor(() => expect(state().lat).toBe(11.934123));
  expect(state().address).toBe('Hotel Bleu');
  rev.mockRestore();
});

test('Find on map lists matches and choosing one sets address and pin', async () => {
  vi.spyOn(osm, 'searchPlaces').mockResolvedValue([{ label: 'Hotel de l\'Orient, White Town', lat: 11.9331, lng: 79.8336 }]);
  render(<Harness initial={{ address: 'Hotel de l Orient', lat: null, lng: null }} />);
  fireEvent.click(screen.getByRole('button', { name: /Find on map/ }));
  fireEvent.click(await screen.findByText(/White Town/));
  expect(state()).toMatchObject({ address: 'Hotel de l\'Orient, White Town', lat: 11.9331, lng: 79.8336 });
  expect(screen.getByText(/Location pinned/)).toBeTruthy();
});

test('GPS is requested only when the customer presses the button, and fills the pin', async () => {
  vi.spyOn(osm, 'reverseGeocode').mockResolvedValue(null);
  const getCurrentPosition = vi.fn((ok) => ok({ coords: { latitude: 11.9341234567, longitude: 79.8309 } }));
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
  render(<Harness initial={{ address: '12 Rue Dumas', lat: null, lng: null }} />);
  expect(getCurrentPosition).not.toHaveBeenCalled();                // never on page load
  fireEvent.click(screen.getByRole('button', { name: /current location/i }));
  await waitFor(() => expect(state()).toMatchObject({ address: '12 Rue Dumas', lat: 11.934123, lng: 79.8309 }));
  expect(screen.getByText(/Location pinned/)).toBeTruthy();
});

test('a denied GPS permission shows a helpful message and keeps the typed address', async () => {
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (_ok, err) => err(new Error('denied')) }, configurable: true });
  render(<Harness initial={{ address: 'Hotel X', lat: null, lng: null }} />);
  fireEvent.click(screen.getByRole('button', { name: /current location/i }));
  expect(await screen.findByText(/Could not get your location/)).toBeTruthy();
  expect(screen.getByLabelText(/Delivery address/).value).toBe('Hotel X');
});

test('instant delivery-area check: inside and outside the shop radius', () => {
  const info = { deliveryCenterLat: 11.9416, deliveryCenterLng: 79.8083, maxRadiusKm: 5 };
  const { unmount } = render(<Harness initial={{ address: 'Near shop', lat: 11.95, lng: 79.81 }} info={info} />);
  expect(screen.getByText(/We deliver here/)).toBeTruthy();
  unmount();
  render(<Harness initial={{ address: 'Far away', lat: 12.2, lng: 79.8 }} info={info} />);
  expect(screen.getByText(/Outside our delivery area/)).toBeTruthy();
});
