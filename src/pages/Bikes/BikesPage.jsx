import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listCatalogue, searchAvailability } from '../../api/bikes';
import BikeCard from '../../components/bikes/BikeCard';
import BikeCardSkeleton from '../../components/bikes/BikeCardSkeleton';
import BikeFilters from '../../components/bikes/BikeFilters';
import { SearchX } from 'lucide-react';
import BookingSearch from '../../components/booking/BookingSearch';
import { EMPTY_FILTERS, applyFilters, sortBikes } from '../../utils/filters';

export default function BikesPage() {
  const [sp] = useSearchParams();
  const params = Object.fromEntries(sp);
  const hasDates = Boolean(params.pickup && params.return);
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, category: params.category ?? '' });

  // With dates: only bikes genuinely free for that window. Without: the whole catalogue, so visitors can browse first.
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: hasDates ? ['availability', params] : ['catalogue'],
    queryFn: () => (hasDates ? searchAvailability(params) : listCatalogue()),
  });
  const categories = useMemo(() => [...new Set((data ?? []).map((b) => b.category))].sort(), [data]);
  const bikes = useMemo(() => sortBikes(applyFilters(data ?? [], filters), filters.sort), [data, filters]);

  return (
    <div>
    <div className="on-dark relative overflow-hidden bg-ink text-white">
      <div aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold sm:text-5xl">{hasDates ? 'Bikes available for your dates' : 'Our bikes'}</h1>
      <div className="mt-6"><BookingSearch initial={params.pickup ? {
        pickupDate: params.pickup.slice(0, 10), pickupTime: params.pickup.slice(11, 16),
        returnDate: params.return?.slice(0, 10), returnTime: params.return?.slice(11, 16), location: params.location ?? '' } : undefined} /></div>
      {!hasDates && <p className="mt-4 text-sm text-white/60">Choose your dates above to see which bikes are free and book one.</p>}
      </div>
    </div>

    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div><BikeFilters value={filters} onChange={setFilters} categories={categories} /></div>
      <p className="mt-5 text-sm font-semibold text-ink/60" aria-live="polite">{data ? `${bikes.length} bike${bikes.length === 1 ? '' : 's'}` : ' '}</p>
      <div className="mt-3 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {isPending && Array.from({ length: 6 }, (_, i) => <BikeCardSkeleton key={i} />)}
        {bikes.map((b) => <BikeCard key={b.id} bike={b} />)}
      </div>
      {isError && (
        <div role="alert" className="mt-10 rounded-3xl bg-red-50 p-6 text-center text-red-800">
          {error.message} <button onClick={() => refetch()} className="btn btn-dark btn-sm ml-2">Retry</button>
        </div>
      )}
      {data && data.length === 0 && <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-14 text-center text-ink/60"><SearchX size={36} aria-hidden="true" /><p>{hasDates ? 'No bikes are free for those dates. Try different times.' : 'No bikes have been added yet.'}</p></div>}
      {data && data.length > 0 && bikes.length === 0 && <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-14 text-center text-ink/60"><SearchX size={36} aria-hidden="true" /><p>No bikes match these filters.</p></div>}
    </div>
    </div>
  );
}
