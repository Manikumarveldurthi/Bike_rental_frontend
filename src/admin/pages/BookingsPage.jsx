import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listBookings } from '../../api/admin';
import { formatINR, formatWhen } from '../../utils/money';
import { downloadInvoice } from '../../utils/invoice';
import { Card, Chip, ErrorNote } from '../components/Ui';

export default function BookingsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const { data, isPending, error } = useQuery({
    queryKey: ['admin', 'bookings', q, status, page],
    queryFn: () => listBookings({ q: q || undefined, status: status || undefined, page, size: 20 }),
    placeholderData: (prev) => prev,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Bookings</h1>
      <div className="flex flex-wrap gap-3">
        <input aria-label="Search bookings" placeholder="Starts with: reference, name or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }}
          className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" />
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm">
          <option value="">All statuses</option>
          {['PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
        </select>
      </div>
      <ErrorNote error={error} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['Reference', 'Customer', 'Bike', 'Pickup', 'Status', 'Total', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {isPending && <tr><td colSpan={7} className="p-6 text-center text-ink/50">Loading…</td></tr>}
            {data?.items.map((b) => (
              <tr key={b.reference} className="border-t border-black/5">
                <td className="px-4 py-3 font-mono font-bold">{b.reference}</td>
                <td className="px-4 py-3">{b.customerName}<br /><span className="text-ink/50">{b.customerPhone}</span></td>
                <td className="px-4 py-3">{b.bikeName}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatWhen(b.pickup)}</td>
                <td className="px-4 py-3"><Chip value={b.status} /></td>
                <td className="px-4 py-3">{formatINR(b.totalAmount)}</td>
                <td className="px-4 py-3">{(b.status === 'CONFIRMED' || b.status === 'COMPLETED') && <button onClick={() => downloadInvoice(b.reference).catch(() => alert('Could not create the invoice.'))} className="text-xs font-semibold underline">Invoice</button>}</td>
              </tr>
            ))}
            {data?.items.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-ink/50">No bookings match.</td></tr>}
          </tbody>
        </table>
      </Card>
      <div className="flex items-center justify-between text-sm">
        <button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-full border border-ink px-4 py-1.5 disabled:opacity-30">Previous</button>
        <span>Page {page + 1} of {pages}</span>
        <button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className="rounded-full border border-ink px-4 py-1.5 disabled:opacity-30">Next</button>
      </div>
    </div>
  );
}
