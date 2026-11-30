import { useRef } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { getBooking } from '../../api/booking';
import { formatINR, formatWhen } from '../../utils/money';

const GIVE_UP_MS = 2 * 60_000;

export default function BookingSuccessPage() {
  const { reference } = useParams();
  const problem = useLocation().state?.problem;
  const started = useRef(Date.now());
  // Payment confirmation can arrive via webhook shortly after the checkout callback, so poll for a couple of minutes while pending.
  const { data, isPending, isError, error } = useQuery({
    queryKey: ['booking', reference],
    queryFn: () => getBooking(reference),
    refetchInterval: (q) => (q.state.data?.status === 'PENDING_PAYMENT' && Date.now() - started.current < GIVE_UP_MS ? 3000 : false),
  });
  if (isPending) return <div role="status" className="grid min-h-[40vh] place-items-center p-10"><span className="h-10 w-10 animate-spin rounded-full border-4 border-ink/10 border-t-brand" aria-hidden="true" /><span className="sr-only">Loading…</span></div>;
  if (isError) return <p role="alert" className="p-10 text-center text-red-700">{error.message}</p>;

  const ok = data.status === 'CONFIRMED' || data.status === 'COMPLETED';
  const dead = data.status === 'CANCELLED' || data.status === 'REJECTED';
  const stalled = !ok && !dead && Date.now() - started.current >= GIVE_UP_MS;
  const tone = ok ? 'bg-emerald-100 text-emerald-600' : dead ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600';
  const heading = ok ? 'Booking confirmed' : dead ? 'Booking not completed' : 'Confirming your payment…';

  return (
    <section className="mx-auto max-w-lg px-4 py-12 text-center sm:py-16">
      <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        className={`mx-auto grid h-24 w-24 place-items-center rounded-full ring-8 ring-white shadow-lift ${tone}`}>
        {ok ? <CheckCircle2 size={44} aria-hidden="true" /> : dead ? <XCircle size={44} aria-hidden="true" /> : <Clock size={44} aria-hidden="true" />}
      </motion.div>
      <h1 className="mt-7 font-display text-3xl font-extrabold sm:text-4xl">{heading}</h1>
      <p className="mt-2 text-ink/60">Reference <span className="rounded-lg bg-brand/30 px-2 py-0.5 font-mono font-bold text-ink">{data.reference}</span></p>
      {ok && <p className="mt-2 text-sm text-ink/60">We have sent the details to your WhatsApp and email. Keep your driving licence and photo ID ready.</p>}
      {problem && !ok && <p role="alert" className="mt-4 rounded-2xl bg-amber-50 p-3.5 text-sm text-amber-900">{problem}</p>}
      {stalled && (
        <p role="alert" className="mt-4 rounded-2xl bg-amber-50 p-3.5 text-sm text-amber-900">
          This is taking longer than usual. If money was deducted, please contact us and quote your reference. We will confirm the booking or refund you.
        </p>
      )}
      <div className="card mt-8 p-6 text-left text-sm">
        <p><span className="text-ink/50">Bike</span><br />{data.bikeName}</p>
        <p className="mt-3"><span className="text-ink/50">Pickup</span><br />{formatWhen(data.pickup)}</p>
        <p className="mt-3"><span className="text-ink/50">Return</span><br />{formatWhen(data.return)}</p>
        <p className="mt-3"><span className="text-ink/50">Total</span><br />{formatINR(data.quote.totalAmount)}</p>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/account/bookings" className="btn btn-dark">My bookings</Link>
        <Link to="/" className="btn btn-outline">Back to home</Link>
      </div>
    </section>
  );
}
