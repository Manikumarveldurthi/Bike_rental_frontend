import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Fuel, Gauge, Route, Settings2, ShieldCheck } from 'lucide-react';
import { getBike } from '../../api/booking';
import { formatINR } from '../../utils/money';
import WishlistButton from '../../components/bikes/WishlistButton';
import ReviewsSection from '../../components/bikes/ReviewsSection';

export default function BikeDetailsPage() {
  const { id } = useParams();
  const { search } = useLocation();
  const hasDates = new URLSearchParams(search).has('pickup');
  const { data, isPending, isError, error } = useQuery({ queryKey: ['bike', id], queryFn: () => getBike(id) });
  const [shot, setShot] = useState(0);

  if (isPending) return <div className="mx-auto max-w-6xl p-10"><div className="skeleton aspect-video rounded-3xl" /></div>;
  if (isError) return <p role="alert" className="p-10 text-center text-red-700">{error.message}</p>;

  const { summary: b } = data;
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_22rem]">
      <div>
        <div className="aspect-video overflow-hidden rounded-3xl bg-surface shadow-card">
          {(data.images[shot] ?? b.imageUrl) && <img key={shot} src={data.images[shot] ?? b.imageUrl} alt={b.name} className="page-in h-full w-full object-cover" />}
        </div>
        {data.images.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {data.images.map((u, i) => (
              <button key={u} onClick={() => setShot(i)} aria-label={`Photo ${i + 1}`} className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition duration-200 hover:-translate-y-0.5 ${i === shot ? 'border-brand ring-2 ring-ink' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                <img src={u} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <p className="mt-7 text-sm font-semibold text-ink/50">{b.brand} · {b.category}</p>
        <div className="flex items-start justify-between gap-3"><h1 className="font-display text-3xl font-extrabold sm:text-5xl">{b.name}</h1><WishlistButton modelId={b.id} className="shrink-0 border border-line" /></div>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink/70">{data.description}</p>
        <dl className="mt-8 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[['Engine', `${b.engineCc} cc`, Gauge], ['Transmission', b.transmission, Settings2], ['Fuel', data.fuelType, Fuel], ['Mileage', data.mileageKmpl ? `${data.mileageKmpl} km/l` : '—', Route]].map(([k, v, Icon]) => (
            <div key={k} className="card card-hover p-4"><Icon size={18} className="mb-3 text-ink/40" aria-hidden="true" /><dt className="text-ink/50">{k}</dt><dd className="font-display text-base font-bold lowercase first-letter:uppercase">{v}</dd></div>
          ))}
        </dl>
        <ReviewsSection modelId={b.id} />
      </div>
      <aside className="card h-fit p-6 shadow-lift lg:sticky lg:top-24">
        <p><span className="font-display text-4xl font-extrabold">{formatINR(b.pricePerDay)}</span><span className="text-ink/50"> /day</span></p>
        <p className="mt-1 text-sm text-ink/60">Refundable deposit: {formatINR(data.securityDeposit)}</p>
        {hasDates ? (
          <Link to={`/book/${id}${search}`} className="btn btn-primary btn-lg btn-block mt-6">Book this bike <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></Link>
        ) : (
          <Link to="/" className="btn btn-dark btn-lg btn-block mt-6">Choose dates first <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></Link>
        )}
        <ul className="mt-6 space-y-3 border-t border-line pt-5 text-sm text-ink/70">
          {['Live availability, no double bookings', 'Full price breakdown before you pay', 'Cancel for free until you pay'].map((t) => (
            <li key={t} className="flex items-start gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>{t}</li>
          ))}
        </ul>
        <p className="mt-5 flex items-center gap-2 rounded-2xl bg-surface p-3 text-xs font-medium text-ink/70"><ShieldCheck size={16} className="shrink-0" aria-hidden="true" /> Prices are confirmed by our server at payment.</p>
      </aside>
    </div>
  );
}
