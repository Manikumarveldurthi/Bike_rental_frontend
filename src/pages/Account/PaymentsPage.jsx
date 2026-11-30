import { useQuery } from '@tanstack/react-query';
import { paymentHistory } from '../../api/account';
import { formatINR, formatWhen } from '../../utils/money';
import StatusPill from './StatusPill';

const LABEL = { CAPTURED: ['Paid', 'green'], CREATED: ['Awaiting payment', 'amber'], FAILED: ['Failed', 'red'], REFUND_REQUIRED: ['Refund in progress', 'amber'], REFUNDED: ['Refunded', 'grey'] };

export default function PaymentsPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['my-payments'], queryFn: paymentHistory });
  if (isPending) return <div className="skeleton h-32 rounded-3xl" />;
  if (error) return <p role="alert" className="text-red-700">{error.message}</p>;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold">Payments</h1>
      {data.length === 0 && <p className="text-ink/60">No payments yet.</p>}
      <ul className="card divide-y divide-line overflow-hidden">
        {data.map((p) => {
          const [label, tone] = LABEL[p.status] ?? [p.status, 'grey'];
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface/70">
              <div><p className="font-display text-lg font-bold">{formatINR(p.amount)}</p><p className="text-xs text-ink/50">Booking {p.bookingReference} · {formatWhen(p.createdAt)}</p></div>
              <StatusPill label={label} tone={tone} />
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-ink/50">Download invoices from <strong>My bookings</strong>.</p>
    </div>
  );
}
