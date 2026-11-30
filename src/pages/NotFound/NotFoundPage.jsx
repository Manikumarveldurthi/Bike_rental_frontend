import { Link } from 'react-router-dom';
import { ArrowRight, Bike } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-xl px-6 py-24 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-brand text-ink shadow-glow"><Bike size={40} aria-hidden="true" /></span>
      <h1 className="mt-6 font-display text-4xl font-bold">Page not found</h1>
      <p className="mt-3 text-ink/60">The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="btn btn-dark btn-lg mt-8">Back to home <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></Link>
    </section>
  );
}
