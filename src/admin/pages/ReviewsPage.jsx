import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listReviews, setReviewStatus } from '../../api/admin';
import { formatWhen } from '../../utils/money';
import { Stars } from '../../components/bikes/Stars';
import { Card, ErrorNote } from '../components/Ui';

export default function ReviewsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const { data, isPending, error } = useQuery({ queryKey: ['admin', 'reviews', status, page], queryFn: () => listReviews({ status: status || undefined, page, size: 20 }), placeholderData: (p) => p });
  const toggle = useMutation({ mutationFn: ({ id, to }) => setReviewStatus(id, to), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'reviews'] }) });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Reviews</h1>
      <p className="text-sm text-ink/60">Customers can only review a rental they completed. Hide a review to remove it from the public bike page; it is kept here and can be shown again.</p>
      <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm">
        <option value="">All</option><option value="PUBLISHED">Published</option><option value="HIDDEN">Hidden</option>
      </select>
      <ErrorNote error={error ?? toggle.error} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['When', 'Bike', 'Customer', 'Review', 'Status', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {isPending && <tr><td colSpan={6} className="p-6 text-center text-ink/50">Loading…</td></tr>}
            {data?.items.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-ink/50">No reviews yet.</td></tr>}
            {data?.items.map((r) => (
              <tr key={r.id} className="border-t border-black/5 align-top">
                <td className="whitespace-nowrap px-4 py-3">{formatWhen(r.createdAt)}</td>
                <td className="px-4 py-3">{r.bike}<p className="font-mono text-xs text-ink/50">{r.reference}</p></td>
                <td className="px-4 py-3">{r.customer}</td>
                <td className="px-4 py-3"><Stars value={r.rating} size={14} />{r.comment && <p className="mt-1 max-w-sm whitespace-pre-line text-xs text-ink/70">{r.comment}</p>}</td>
                <td className="px-4 py-3">{r.status}</td>
                <td className="px-4 py-3"><button disabled={toggle.isPending} onClick={() => toggle.mutate({ id: r.id, to: r.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED' })} className="rounded-full border border-ink px-3 py-1 text-xs font-semibold">{r.status === 'PUBLISHED' ? 'Hide' : 'Show'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {pages > 1 && <div className="flex items-center gap-3 text-sm"><button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-full border border-ink px-3 py-1">Previous</button><span>Page {page + 1} of {pages}</span><button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className="rounded-full border border-ink px-3 py-1">Next</button></div>}
    </div>
  );
}
