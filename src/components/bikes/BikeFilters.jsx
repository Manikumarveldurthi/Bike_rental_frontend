import { EMPTY_FILTERS, activeFilterCount } from '../../utils/filters';

const box = 'field !py-2.5 !text-sm';

export default function BikeFilters({ value, onChange, categories }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const n = activeFilterCount(value);
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-3xl border border-line bg-white p-4 shadow-card" role="search" aria-label="Filter bikes">
      <label className="text-xs font-semibold text-ink/70">Category<select className={`${box} mt-1 block`} value={value.category} onChange={set('category')}>
        <option value="">All</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      <label className="text-xs font-semibold text-ink/70">Gearbox<select className={`${box} mt-1 block`} value={value.transmission} onChange={set('transmission')}>
        <option value="">Any</option><option value="MANUAL">Manual</option><option value="AUTOMATIC">Automatic</option></select></label>
      <label className="text-xs font-semibold text-ink/70">Min ₹/day<input inputMode="numeric" className={`${box} mt-1 block w-24`} value={value.minPrice} onChange={set('minPrice')} /></label>
      <label className="text-xs font-semibold text-ink/70">Max ₹/day<input inputMode="numeric" className={`${box} mt-1 block w-24`} value={value.maxPrice} onChange={set('maxPrice')} /></label>
      <label className="text-xs font-semibold text-ink/70">Sort<select className={`${box} mt-1 block`} value={value.sort} onChange={set('sort')}>
        <option value="recommended">Recommended</option><option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option><option value="engineDesc">Engine size</option></select></label>
      {n > 0 && <button onClick={() => onChange({ ...EMPTY_FILTERS, sort: value.sort })} className="btn btn-outline btn-sm mb-0.5">Clear {n} filter{n > 1 ? 's' : ''}</button>}
    </div>
  );
}
