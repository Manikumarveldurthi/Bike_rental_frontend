import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { myReviews, submitReview } from '../../api/engage';
import { Stars, StarPicker } from '../../components/bikes/Stars';

/** Shown on a COMPLETED booking: the customer's review if they left one, otherwise a short form. */
export default function ReviewBox({ reference }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['my-reviews'], queryFn: myReviews, staleTime: 60000 });
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const save = useMutation({ mutationFn: submitReview, onSuccess: () => { setOpen(false); qc.invalidateQueries({ queryKey: ['my-reviews'] }); qc.invalidateQueries({ queryKey: ['bike-reviews'] }); } });
  if (!data) return null;
  const mine = data.find((r) => r.reference === reference);
  if (mine) {
    return <div className="text-sm"><span className="mr-2 text-ink/60">Your review</span><Stars value={mine.rating} />{mine.comment && <p className="mt-1 max-w-md text-ink/70">{mine.comment}</p>}</div>;
  }
  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-outline btn-sm">Rate this ride</button>;
  return (
    <div className="w-full max-w-md space-y-3 rounded-2xl bg-surface p-4">
      <StarPicker value={rating} onChange={setRating} />
      <label className="block text-sm font-medium">Comment (optional)
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3} className="mt-1 w-full rounded-xl border border-black/10 bg-white p-3 text-sm" />
      </label>
      {save.error && <p role="alert" className="text-sm text-red-700">{save.error.message}</p>}
      <div className="flex gap-2">
        <button disabled={rating === 0 || save.isPending} onClick={() => save.mutate({ reference, rating, comment })} className="btn btn-primary btn-sm">{save.isPending ? 'Saving…' : 'Submit review'}</button>
        <button onClick={() => setOpen(false)} className="btn btn-outline btn-sm">Cancel</button>
      </div>
    </div>
  );
}
