import { ArrowUpRight, Clock, Route } from 'lucide-react';
import { Item, fadeUp } from './Reveal';

// Approximate road distances from White Town; they depend on traffic and route, so they are labelled as estimates.
const rides = [
  { name: 'Promenade Beach', km: 'in town', time: '5–10 min', tip: 'Sunrise ride along the seafront; scooters are easiest in the narrow French Quarter lanes.' },
  { name: 'Auroville (Matrimandir)', km: '≈ 10 km', time: '≈ 25 min', tip: 'Easy half-day ride. Check the Auroville visitor information for viewing and entry arrangements.' },
  { name: 'Paradise Beach (Chunnambar)', km: '≈ 8 km', time: '≈ 20 min', tip: 'A boat ride from the Chunnambar boat house takes you to the beach; carry a little cash for tickets.' },
  { name: 'Serenity Beach', km: '≈ 9 km', time: '≈ 25 min', tip: 'Quiet morning ride north of town; combine it with Auroville.' },
  { name: 'Mahabalipuram via ECR', km: '≈ 100 km', time: '≈ 2.5–3 h', tip: 'A full-day coastal ride. Start early, plan fuel stops and keep your licence handy.' },
];

const mapsUrl = (name) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} Pondicherry`)}`;

export default function RideGuide() {
  return (
    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {rides.map((r) => (
        <Item key={r.name} variants={fadeUp} className="card card-hover group flex flex-col p-7">
          <div className="flex items-center justify-between">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-brand transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-brand group-hover:text-ink"><Route size={22} aria-hidden="true" /></span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold"><Clock size={13} aria-hidden="true" />{r.time}</span>
          </div>
          <h3 className="mt-5 font-display text-xl font-bold">{r.name}</h3>
          <p className="mt-1 text-sm font-semibold text-ink/70">{r.km}</p>
          <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-ink/60">{r.tip}</p>
          <a href={mapsUrl(r.name)} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-6 self-start">
            Open in Maps <ArrowUpRight size={14} className="btn-arrow" aria-hidden="true" />
          </a>
        </Item>
      ))}
      <p className="text-xs text-ink/50 sm:col-span-2 lg:col-span-3">Distances and times are approximate road estimates from White Town and change with traffic.</p>
    </div>
  );
}
