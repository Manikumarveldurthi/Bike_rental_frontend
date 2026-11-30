import { Link } from 'react-router-dom';
import { Bike, MapPin, Phone, Mail } from 'lucide-react';
import { usePublicInfo } from '../../api/info';

const col = 'text-sm text-white/60 transition-colors hover:text-brand';

export default function Footer() {
  const info = usePublicInfo();
  return (
    <footer className="on-dark relative overflow-hidden bg-ink text-sm text-white/60">
      <div className="mx-auto grid max-w-[83rem] gap-10 px-4 pb-10 pt-16 sm:px-6 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <Link to="/" className="inline-flex items-center gap-2.5 font-display text-xl font-bold text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-ink"><Bike size={22} aria-hidden="true" /></span>
            Pondy Rides
          </Link>
          <p className="max-w-sm text-base leading-relaxed text-white/60">Rent a bike in {info?.city ?? 'Pondicherry'} and we deliver it to your hotel.</p>
        </div>

        <nav className="md:col-span-3" aria-label="Footer">
          <p className="mb-4 font-display text-sm font-bold text-white">Explore</p>
          <ul className="space-y-3">
            <li><Link to="/bikes" className={col}>Bikes</Link></li>
            <li><Link to="/#how-it-works" className={col}>How it works</Link></li>
            <li><Link to="/#faq" className={col}>FAQ</Link></li>
            <li><Link to="/login" className={col}>Sign in</Link></li>
          </ul>
        </nav>

        <div className="space-y-3 md:col-span-4">
          <p className="mb-4 font-display text-sm font-bold text-white">Contact</p>
          <p>© {new Date().getFullYear()} Pondy Rides · {info?.city ?? 'Pondicherry'}</p>
          {info?.address && <p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" /><span>{info.address}</span></p>}
          {info?.contactPhone && (
            <p className="flex items-center gap-2"><Phone size={16} className="shrink-0 text-brand" aria-hidden="true" />
              <a href={`tel:${info.contactPhone.replace(/\s+/g, '')}`} className="hover:text-brand">{info.contactPhone}</a></p>
          )}
          {info?.contactEmail && (
            <p className="flex items-center gap-2"><Mail size={16} className="shrink-0 text-brand" aria-hidden="true" />
              <a href={`mailto:${info.contactEmail}`} className="hover:text-brand">{info.contactEmail}</a></p>
          )}
        </div>
      </div>
      <p aria-hidden="true" className="pointer-events-none select-none whitespace-nowrap px-4 text-center font-display text-[clamp(3.5rem,13vw,12rem)] font-extrabold leading-[0.8] tracking-tighter text-white/[0.04]">
        PONDY RIDES
      </p>
    </footer>
  );
}
