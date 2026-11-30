export const EMPTY_FILTERS = { category: '', transmission: '', minPrice: '', maxPrice: '', sort: 'recommended' };

const num = (v) => (v === '' || v == null ? null : Number(v));

export function applyFilters(list, f) {
  const min = num(f.minPrice);
  const max = num(f.maxPrice);
  return list.filter((b) =>
    (!f.category || b.category === f.category) &&
    (!f.transmission || b.transmission === f.transmission) &&
    (min == null || Number(b.pricePerDay) >= min) &&
    (max == null || Number(b.pricePerDay) <= max));
}

const sorters = {
  recommended: () => 0,                       // server order: cheapest first, then name
  priceAsc: (a, b) => a.pricePerDay - b.pricePerDay,
  priceDesc: (a, b) => b.pricePerDay - a.pricePerDay,
  engineDesc: (a, b) => b.engineCc - a.engineCc,
};

export const sortBikes = (list, sort) => [...list].sort(sorters[sort] ?? sorters.recommended);
export const activeFilterCount = (f) => ['category', 'transmission', 'minPrice', 'maxPrice'].filter((k) => f[k] !== '').length;
