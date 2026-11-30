import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { myBookings } from '../../api/account';
import { useAuth } from '../../context/AuthContext';
import { summarize, describeStatus } from '../../utils/bookings';
import { formatWhen } from '../../utils/money';
import StatusPill from './StatusPill';

const Box = ({ title, children }) => <section className="card card-hover p-6"><h2 className="text-sm font-semibold text-ink/50">{title}</h2><div className="mt-2">{children}</div></section>;

function Card({ b }) {
  const s = describeStatus(b);
  return (
    <div>
      <div className="flex items-start justify-between gap-2"><p className="font-display text-lg font-bold">{b.bikeName}</p><StatusPill {...s} /></div>
      <p className="text-sm text-ink/60">{formatWhen(b.pickup)} → {formatWhen(b.return)}</p>
      <p className="mt-1 font-mono text-xs">{b.reference}</p>
    </div>
  );
}

export default function OverviewPage() {
  const { user } = useAuth();
  const { data, isPending, error } = useQuery({ queryKey: ['my-bookings'], queryFn: myBookings });
  if (isPending) return <div className="skeleton h-40 rounded-3xl" />;
  if (error) return <p role="alert" className="text-red-700">{error.message}</p>;
  const s = summarize(data);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold">Hello, {user.fullName.split(' ')[0]}</h1>
      {s.pending.length > 0 && (
        <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
          You have a booking waiting for payment. <Link to="/account/bookings" className="underline">View it</Link>
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Box title="Active rental">{s.active ? <Card b={s.active} /> : <p className="text-ink/50">No bike with you right now.</p>}</Box>
        <Box title="Next booking">{s.upcoming ? <Card b={s.upcoming} /> : <p className="text-ink/50">Nothing coming up. <Link to="/" className="font-semibold text-ink underline">Book a bike</Link></p>}</Box>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Box title="Total bookings"><p className="font-display text-4xl font-extrabold">{s.total}</p></Box>
        <Box title="Completed rentals"><p className="font-display text-4xl font-extrabold">{s.completed}</p></Box>
      </div>
    </div>
  );
}
