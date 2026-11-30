import { test, expect } from 'vitest';
import { applyFilters, sortBikes, EMPTY_FILTERS, activeFilterCount } from '../utils/filters';
import { modelSchema, toModelRequest } from '../validations/model';

const bikes = [
  { id: 1, name: 'A', category: 'Scooter', transmission: 'AUTOMATIC', pricePerDay: 500, engineCc: 110 },
  { id: 2, name: 'B', category: 'Cruiser', transmission: 'MANUAL', pricePerDay: 1500, engineCc: 350 },
  { id: 3, name: 'C', category: 'Commuter', transmission: 'MANUAL', pricePerDay: 700, engineCc: 150 },
];
const F = (o) => ({ ...EMPTY_FILTERS, ...o });
const ids = (l) => l.map((b) => b.id);

test('no filters returns everything', () => expect(ids(applyFilters(bikes, F({})))).toEqual([1, 2, 3]));
test('category and gearbox filters combine', () => {
  expect(ids(applyFilters(bikes, F({ category: 'Cruiser' })))).toEqual([2]);
  expect(ids(applyFilters(bikes, F({ transmission: 'MANUAL' })))).toEqual([2, 3]);
  expect(ids(applyFilters(bikes, F({ transmission: 'MANUAL', category: 'Commuter' })))).toEqual([3]);
});
test('price range is inclusive, either end optional', () => {
  expect(ids(applyFilters(bikes, F({ minPrice: '700', maxPrice: '1500' })))).toEqual([2, 3]);
  expect(ids(applyFilters(bikes, F({ maxPrice: '500' })))).toEqual([1]);
  expect(ids(applyFilters(bikes, F({ minPrice: '1000' })))).toEqual([2]);
});
test('sorting does not mutate the input', () => {
  const copy = [...bikes];
  expect(ids(sortBikes(bikes, 'priceDesc'))).toEqual([2, 3, 1]);
  expect(ids(sortBikes(bikes, 'priceAsc'))).toEqual([1, 3, 2]);
  expect(ids(sortBikes(bikes, 'engineDesc'))).toEqual([2, 3, 1]);
  expect(bikes).toEqual(copy);
});
test('active filter count ignores sort', () => expect(activeFilterCount(F({ category: 'x', sort: 'priceAsc', maxPrice: '5' }))).toBe(2));

const ok = { name: 'Honda Activa', brand: 'Honda', categoryId: '2', engineCc: '110', transmission: 'AUTOMATIC', fuelType: 'petrol', mileageKmpl: '', description: '', pricePerDay: '550', securityDeposit: '2000', active: true };
test('model form accepts what an owner types (strings) and converts to numbers', () => {
  const r = modelSchema.safeParse(ok);
  expect(r.success).toBe(true);
  expect(toModelRequest(r.data)).toMatchObject({ categoryId: 2, engineCc: 110, pricePerDay: 550, securityDeposit: 2000, mileageKmpl: null, fuelType: 'PETROL' });
});
test('model form rejects missing category, negative or non-numeric price', () => {
  expect(modelSchema.safeParse({ ...ok, categoryId: '' }).success).toBe(false);
  expect(modelSchema.safeParse({ ...ok, pricePerDay: '-5' }).success).toBe(false);
  expect(modelSchema.safeParse({ ...ok, pricePerDay: 'abc' }).success).toBe(false);
  expect(modelSchema.safeParse({ ...ok, name: 'x' }).success).toBe(false);
});
