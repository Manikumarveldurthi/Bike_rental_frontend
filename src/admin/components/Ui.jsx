export const Card = ({ children, className = '' }) => <div className={`rounded-2xl bg-white p-5 shadow-sm ${className}`}>{children}</div>;

export const Stat = ({ label, value }) => (
  <Card><p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{label}</p><p className="mt-1 font-display text-2xl font-extrabold">{value}</p></Card>
);

const tones = { CONFIRMED: 'bg-sky-100 text-sky-800', ASSIGNED: 'bg-indigo-100 text-indigo-800', OUT_FOR_DELIVERY: 'bg-amber-100 text-amber-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800', RENTAL_ACTIVE: 'bg-emerald-100 text-emerald-800', FAILED_DELIVERY: 'bg-red-100 text-red-800',
  COMPLETED: 'bg-ink/10 text-ink', CANCELLED: 'bg-red-100 text-red-800', PENDING_PAYMENT: 'bg-amber-100 text-amber-800' };

export const Chip = ({ value }) => (
  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tones[value] ?? 'bg-ink/10 text-ink'}`}>{String(value).replaceAll('_', ' ')}</span>
);

export const ErrorNote = ({ error }) => error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p> : null;
