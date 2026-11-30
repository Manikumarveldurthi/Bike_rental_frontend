import { test, expect } from 'vitest';
import { searchSchema } from '../validations/search';

const base = { pickupDate: '2099-11-10', pickupTime: '09:00', returnDate: '2099-11-12', returnTime: '09:00', location: 'White Town' };

test('accepts a valid future range', () => expect(searchSchema.safeParse(base).success).toBe(true));
test('rejects return before pickup', () =>
  expect(searchSchema.safeParse({ ...base, returnDate: '2099-11-09' }).success).toBe(false));
test('rejects equal pickup and return', () =>
  expect(searchSchema.safeParse({ ...base, returnDate: base.pickupDate }).success).toBe(false));
test('rejects past pickup', () =>
  expect(searchSchema.safeParse({ ...base, pickupDate: '2000-01-01' }).success).toBe(false));
test('requires a location', () => expect(searchSchema.safeParse({ ...base, location: ' ' }).success).toBe(false));
