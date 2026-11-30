import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listRefunds, refundPayment, retryRefund } from '../../api/admin';
import { formatINR, formatWhen } from '../../utils/money';
import { Card, ErrorNote } from '../components/Ui';

const TONE = { PROCESSED: 'bg-emerald-100 text-emerald-800', FAILED: 'bg-red-100 text-red-800', REQUESTED: 'bg-amber-100 text-amber-800', PROCESSING: 'bg-amber-100 text-amber-800' };

export default function RefundsPage() {
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ['admin', 'refunds'], queryFn: listRefunds, refetchInterval: 15000 });
  const done = { onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'refunds'] }) };
  const retry = useMutation({ mutationFn: retryRefund, ...done });
  const refund = useMutation({ mutationFn: refundPayment, ...done });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Refunds</h1>
      <p className="text-sm text-ink/60">Refunds go back to the customer's original payment method. A FAILED refund is retried automatically a few times; you can also retry it here.</p>
      <ErrorNote error={error ?? retry.error ?? refund.error} />
      {data?.needsRefund.length > 0 && (
        <Card className="border-l-4 border-amber-500">
          <h2 className="font-display text-lg font-bold">Payments waiting for a refund</h2>
          <p className="mb-3 text-sm text-ink/60">These payments arrived after the reservation expired, so the booking was not confirmed.</p>
          {data.needsRefund.map((n) => (
            <div key={n.paymentId} className="flex flex-wrap items-center justify-between gap-2 border-t border-black/5 py-2 text-sm">
              <span><b>{n.reference}</b> · {n.customerName} · {formatINR(n.amount)}</span>
              <button disabled={refund.isPending} onClick={() => window.confirm(`Refund ${formatINR(n.amount)} in full to ${n.customerName}?`) && refund.mutate(n.paymentId)}
                className="rounded-full border border-ink px-3 py-1 text-xs font-semibold">Refund in full</button>
            </div>
          ))}
        </Card>
      )}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['When', 'Booking', 'Customer', 'Refund', 'Status', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {isPending && <tr><td colSpan={6} className="p-6 text-center text-ink/50">Loading…</td></tr>}
            {data?.refunds.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-ink/50">No refunds yet.</td></tr>}
            {data?.refunds.map((r) => (
              <tr key={r.id} className="border-t border-black/5 align-top">
                <td className="whitespace-nowrap px-4 py-3">{formatWhen(r.createdAt)}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.reference}</td>
                <td className="px-4 py-3">{r.customerName}</td>
                <td className="px-4 py-3">{formatINR(r.amount)}{r.percent != null && <span className="text-ink/50"> ({r.percent}%)</span>}{r.reason && <p className="max-w-xs text-xs text-ink/50">{r.reason}</p>}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[r.status] ?? 'bg-ink/10 text-ink'}`}>{r.status}</span>{r.lastError && <p className="mt-1 max-w-xs text-xs text-red-700">{r.lastError}</p>}</td>
                <td className="px-4 py-3">{r.status !== 'PROCESSED' && <button disabled={retry.isPending} onClick={() => retry.mutate(r.id)} className="rounded-full border border-ink px-3 py-1 text-xs font-semibold">Retry</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
