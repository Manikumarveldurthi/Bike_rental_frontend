import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { downloadFinanceCsv, financeDaily, financeSummary } from '../../api/admin';
import { saveBlob } from '../../utils/download';
import { formatINR } from '../../utils/money';
import { Card, ErrorNote, Stat } from '../components/Ui';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function FinancePage() {
  const now = new Date();
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [dlError, setDlError] = useState(null);
  const [busy, setBusy] = useState('');
  const valid = from && to && from <= to;
  const summary = useQuery({ queryKey: ['finance', 'summary', from, to], queryFn: () => financeSummary(from, to), enabled: valid });
  const daily = useQuery({ queryKey: ['finance', 'daily', from, to], queryFn: () => financeDaily(from, to), enabled: valid });
  const max = Math.max(1, ...(daily.data ?? []).map((d) => Number(d.amount)));

  const download = async (kind) => {
    setDlError(null); setBusy(kind);
    try { saveBlob(await downloadFinanceCsv(kind, from, to), `${kind}_${from}_${to}.csv`); } catch (e) { setDlError(e); } finally { setBusy(''); }
  };
  const s = summary.data;
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold">Finance</h1>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-semibold">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2 text-sm" /></label>
        <label className="text-xs font-semibold">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2 text-sm" /></label>
        {['bookings', 'payments'].map((k) => (
          <button key={k} disabled={!valid || busy === k} onClick={() => download(k)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink px-4 py-2 text-sm font-semibold disabled:opacity-40">
            <Download size={14} aria-hidden="true" /> {busy === k ? 'Preparing…' : `${k === 'bookings' ? 'Bookings' : 'Payments'} CSV`}
          </button>
        ))}
      </div>
      {!valid && <p role="alert" className="text-sm text-red-700">Choose a start date that is not after the end date.</p>}
      <ErrorNote error={summary.error ?? daily.error ?? dlError} />
      {s && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Collected online" value={formatINR(s.collected)} />
          <Stat label="Payments" value={s.payments} />
          <Stat label="Bookings made" value={s.bookings} />
          <Stat label="Average booking" value={formatINR(s.averageBooking)} />
          <Stat label="Balance to collect" value={formatINR(s.balanceToCollect)} />
          <Stat label="Deposits on active rentals" value={formatINR(s.depositsOnActiveRentals)} />
          <Stat label="Refunds owed" value={`${formatINR(s.refundsOwed)} (${s.refundsOwedCount})`} />
        </div>
      )}
      <Card>
        <h2 className="mb-3 font-display font-bold">Daily revenue</h2>
        {daily.isPending && valid && <div className="h-32 animate-pulse rounded-xl bg-ink/10" />}
        {daily.data && (
          <div className="flex h-40 items-end gap-px" role="img" aria-label="Daily revenue chart">
            {daily.data.map((d) => (
              <div key={d.date} title={`${d.date}: ${formatINR(d.amount)} (${d.payments} payments)`} className="flex-1 rounded-t bg-brand"
                style={{ height: `${Math.max(2, (Number(d.amount) / max) * 100)}%`, opacity: Number(d.amount) === 0 ? 0.25 : 1 }} />
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-ink/50">Days are in your business timezone. “Balance to collect”, deposits and refunds owed are today’s totals, not limited to the period. CSVs open in Excel and contain customer names and phone numbers: keep them private.</p>
      </Card>
    </div>
  );
}
