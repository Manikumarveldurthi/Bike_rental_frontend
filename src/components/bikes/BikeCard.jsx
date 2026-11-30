import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Bike, Gauge, Settings2 } from 'lucide-react';
import WishlistButton from './WishlistButton';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function BikeCard({ bike }) {
  const { search } = useLocation();
  return (
    <article className="card card-hover group relative overflow-hidden">
      <WishlistButton modelId={bike.id} className="absolute right-3 top-3 z-10" />
      <Link to={`/bikes/${bike.id}${search}`} tabIndex={-1} aria-hidden="true" className="relative block aspect-[4/3] overflow-hidden bg-surface">
        {bike.imageUrl
          ? (
            <img src={bike.imageUrl} alt={bike.name} loading="lazy"
              className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110" />
          )
          : <div className="grid h-full w-full place-items-center text-ink/15"><Bike size={96} strokeWidth={1.25} aria-hidden="true" /></div>}
        {bike.imageUrl && <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" aria-hidden="true" />}
        {bike.availableUnits === undefined
          ? <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur">Pick dates</span>
          : (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />{bike.availableUnits} available
            </span>
          )}
      </Link>
      <div className="p-5">
        <p className="text-xs font-semibold text-ink/50">{bike.brand} · {bike.category}</p>
        <h3 className="mt-0.5 font-display text-xl font-bold leading-snug">{bike.name}</h3>
        <p className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-ink/70">
          <span className="flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1"><Gauge size={13} aria-hidden="true" />{bike.engineCc} cc</span>
          <span className="flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1"><Settings2 size={13} aria-hidden="true" /><span className="inline-block lowercase first-letter:uppercase">{bike.transmission}</span></span>
        </p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          <p><span className="font-display text-2xl font-extrabold">{inr.format(bike.pricePerDay)}</span><span className="text-sm text-ink/50"> /day</span></p>
          <Link to={`/bikes/${bike.id}${search}`} className="btn btn-primary btn-sm">
            {bike.availableUnits === undefined ? "View" : "Book now"} <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
