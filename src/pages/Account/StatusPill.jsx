const tones = { green: 'bg-emerald-100 text-emerald-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-800', grey: 'bg-ink/10 text-ink' };
export default function StatusPill({ label, tone }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${tones[tone] ?? tones.grey}`}>{label}</span>;
}
