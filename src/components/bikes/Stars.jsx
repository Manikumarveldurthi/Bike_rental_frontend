import { Star } from 'lucide-react';

/** Read-only stars (value may be fractional, e.g. 4.3 -> 4 filled). */
export function Stars({ value, size = 16 }) {
  const full = Math.round(Number(value) || 0);
  return (
    <span role="img" aria-label={`${Number(value).toFixed(1)} out of 5 stars`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} aria-hidden="true" className={n <= full ? 'fill-amber-400 text-amber-400' : 'text-ink/20'} />)}
    </span>
  );
}

/** Clickable 1-5 star picker (radio group, keyboard friendly). */
export function StarPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Your rating" className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)}
          className="rounded p-0.5 transition active:scale-90">
          <Star size={28} aria-hidden="true" className={n <= value ? 'fill-amber-400 text-amber-400' : 'text-ink/25 hover:text-amber-300'} />
        </button>
      ))}
    </div>
  );
}
