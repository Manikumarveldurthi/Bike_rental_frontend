import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { bikeReviews } from '../../api/engage';
import { formatWhen } from '../../utils/money';
import { Stars } from './Stars';

export default function ReviewsSection({ modelId }) {
  const [page, setPage] = useState(0);
  const { data, isPending, isError } = useQuery({ queryKey: ['bike-reviews', modelId, page], queryFn: () => bikeReviews(modelId, page), placeholderData: (p) => p });
  if (isPending) return <div className="skeleton mt-10 h-24 rounded-2xl" />;
  if (isError) return null;                                   // reviews are a nice-to-have; never break the page
  const { summary, reviews } = data;
  const pages = Math.max(1, Math.ceil(reviews.total / reviews.size));
  return (
    <section aria-labelledby="reviews-h" className="mt-12">
      <h2 id="reviews-h" className="font-display text-2xl font-extrabold">Rider reviews</h2>
      {summary.count === 0
        ? <p className="mt-2 text-ink/60">No reviews yet. Riders can review this bike after their rental is completed.</p>
        : (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <p className="font-display text-4xl font-extrabold">{Number(summary.average).toFixed(1)}</p>
              <div><Stars value={summary.average} size={20} /><p className="text-sm text-ink/60">{summary.count} review{summary.count > 1 ? 's' : ''}</p></div>
              <ul className="ml-auto hidden min-w-[10rem] space-y-1 text-xs text-ink/60 sm:block" aria-label="Rating breakdown">
                {[5, 4, 3, 2, 1].map((n) => (
                  <li key={n} className="flex items-center gap-2"><span className="w-3">{n}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10"><span className="block h-full bg-amber-400" style={{ width: `${(summary.distribution[n - 1] / summary.count) * 100}%` }} /></span>
                    <span className="w-6 text-right">{summary.distribution[n - 1]}</span></li>
                ))}
              </ul>
            </div>
            <ul className="mt-5 space-y-4">
              {reviews.items.map((r) => (
                <li key={r.id} className="card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><Stars value={r.rating} /><span className="text-xs text-ink/50">{r.name} · {formatWhen(r.createdAt)}</span></div>
                  {r.comment && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/80">{r.comment}</p>}
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="mt-4 flex items-center gap-3 text-sm">
                <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn btn-outline btn-sm">Previous</button>
                <span className="text-ink/60">Page {page + 1} of {pages}</span>
                <button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className="btn btn-outline btn-sm">Next</button>
              </div>
            )}
          </>
        )}
    </section>
  );
}
