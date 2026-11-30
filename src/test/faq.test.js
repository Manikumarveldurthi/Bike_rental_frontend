import { test, expect } from 'vitest';
import { buildFaqs } from '../utils/faq';
import { savingTip } from '../utils/pricingTips';
import { uuid } from '../utils/uuid';

const text = (info) => buildFaqs(info).map((f) => `${f.q} ${f.a}`).join(' ');

test('with no shop settings the FAQ stays generic and invents no numbers', () => {
  const t = text(undefined);
  expect(t).toContain('full amount online');
  expect(t).not.toMatch(/within \d+ km/);
  expect(t).not.toMatch(/Delivery costs/);
});

test('owner settings flow into the answers', () => {
  const t = text({ advancePercent: 25, deliveryCharge: 200, maxRadiusKm: 12, taxPercent: 18, bufferMinutes: 45, contactPhone: '9000000000' });
  expect(t).toContain('25% of the total');
  expect(t).toMatch(/Delivery costs/);
  expect(t).toContain('within 12 km');
  expect(t).toContain('Tax of 18%');
  expect(t).toContain('45-minute gap');
  expect(t).toContain('9000000000');
});

test('every FAQ entry has a question and a non-empty answer', () => {
  for (const f of buildFaqs({})) { expect(f.q.length).toBeGreaterThan(5); expect(f.a.length).toBeGreaterThan(20); }
});

test('saving tip only appears when a trip barely overruns a 24h block', () => {
  const quote = { rentalAmount: '1000.00', billedDays: 2 };
  expect(savingTip('2026-12-01T09:00', '2026-12-02T11:00', quote)?.text).toMatch(/Return 2 h earlier/);   // 26 h => 2 days, 2 h over
  expect(savingTip('2026-12-01T09:00', '2026-12-02T09:00', { rentalAmount: '500', billedDays: 1 })).toBeNull();   // exact day
  expect(savingTip('2026-12-01T09:00', '2026-12-02T19:00', quote)).toBeNull();                          // 10 h over: not worth suggesting
  expect(savingTip('2026-12-01T09:00', '2026-12-01T12:00', { rentalAmount: '500', billedDays: 1 })).toBeNull();
});

test('uuid works without crypto.randomUUID (plain-http testing)', () => {
  const orig = globalThis.crypto;
  Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: orig.getRandomValues.bind(orig) }, configurable: true });
  try {
    const a = uuid(); const b = uuid();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(8);
  } finally { Object.defineProperty(globalThis, 'crypto', { value: orig, configurable: true }); }
});
