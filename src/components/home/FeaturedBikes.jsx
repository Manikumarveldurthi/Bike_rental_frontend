import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { listCatalogue, listCategories } from '../../api/bikes';
import BikeCard from '../bikes/BikeCard';
import BikeCardSkeleton from '../bikes/BikeCardSkeleton';

/** Real catalogue data (never hardcoded). Renders nothing if the owner has not added bikes yet. */
export default function FeaturedBikes() {
  const bikes = useQuery({ queryKey: ['catalogue'], queryFn: listCatalogue });
  const cats = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  if (bikes.isError || (bikes.data && bikes.data.length === 0)) return null;
  return (
    <section id="bikes" className="px-4 py-20 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">Pick your ride</h2>
          <Link to="/bikes" className="btn btn-outline">See all bikes <ArrowRight size={16} className="btn-arrow" aria-hidden="true" /></Link>
        </div>
        {cats.data?.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {cats.data.map((c) => <Link key={c.id} to={`/bikes?category=${encodeURIComponent(c.name)}`} className="chip">{c.name}</Link>)}
          </div>
        )}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {bikes.isPending && Array.from({ length: 3 }, (_, i) => <BikeCardSkeleton key={i} />)}
          {bikes.data?.slice(0, 6).map((b) => <BikeCard key={b.id} bike={b} />)}
        </div>
      </div>
    </section>
  );
}
