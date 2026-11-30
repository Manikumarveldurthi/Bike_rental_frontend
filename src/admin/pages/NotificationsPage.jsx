import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listNotifications, retryNotification } from '../../api/admin';
import { formatWhen } from '../../utils/money';
import { Card, Chip, ErrorNote } from '../components/Ui';

export default function NotificationsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const { data, isPending, error } = useQuery({
    queryKey: ['admin', 'notifications', status, page],
    queryFn: () => listNotifications({ status: status || undefined, page, size: 20 }),
    refetchInterval: 15000, placeholderData: (p) => p,
  });
  const retry = useMutation({ mutationFn: retryNotification, onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }) });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Notifications</h1>
      <p className="text-sm text-ink/60">PENDING messages also wait here when WhatsApp/email credentials are not set yet. FAILED ones can be retried.</p>
      <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm">
        <option value="">All</option>
        <option value="PENDING">Pending</option><option value="SENT">Sent</option><option value="DEAD">Failed</option>
      </select>
      <ErrorNote error={error ?? retry.error} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['When', 'Channel', 'To', 'Message', 'Status', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {isPending && <tr><td colSpan={6} className="p-6 text-center text-ink/50">Loading…</td></tr>}
            {data?.items.map((n) => (
              <tr key={n.id} className="border-t border-black/5 align-top">
                <td className="whitespace-nowrap px-4 py-3">{formatWhen(n.createdAt)}</td>
                <td className="px-4 py-3">{n.channel}</td>
                <td className="px-4 py-3">{n.recipient}</td>
                <td className="px-4 py-3">{n.template.replaceAll('_', ' ').toLowerCase()}{n.lastError && <p className="mt-1 max-w-xs text-xs text-red-700">{n.lastError}</p>}</td>
                <td className="px-4 py-3"><Chip value={n.status === 'DEAD' ? 'FAILED_DELIVERY' : n.status === 'SENT' ? 'DELIVERED' : 'ASSIGNED'} /><span className="sr-only">{n.status}</span></td>
                <td className="px-4 py-3">{n.status === 'DEAD' && <button onClick={() => retry.mutate(n.id)} disabled={retry.isPending} className="rounded-full border border-ink px-3 py-1 text-xs font-semibold">Retry</button>}</td>
              </tr>
            ))}
            {data?.items.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-ink/50">Nothing here yet.</td></tr>}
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
