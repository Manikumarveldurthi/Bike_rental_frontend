import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCoupon, listCoupons, setCouponActive } from '../../api/admin';
import { formatINR, formatWhen } from '../../utils/money';
import { Card, ErrorNote } from '../components/Ui';

const EMPTY = { code: '', description: '', type: 'PERCENT', value: '', maxDiscount: '', minSubtotal: '', startsOn: '', endsOn: '', usageLimit: '', perUserLimit: '1', firstBookingOnly: false };
const field = 'mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm';

const num = (v) => (v === '' ? null : Number(v));
/** "20% off (max Rs. 300)" / "Rs. 150 off" */
const describe = (c) => (c.type === 'PERCENT' ? `${Number(c.value)}% off${c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ''}` : `${formatINR(c.value)} off`);

export default function CouponsPage() {
  const qc = useQueryClient();
  const [f, setF] = useState(EMPTY);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const { data, isPending, error } = useQuery({ queryKey: ['admin', 'coupons'], queryFn: listCoupons });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'coupons'] });
  const create = useMutation({
    mutationFn: () => createCoupon({
      code: f.code.trim(), description: f.description.trim() || null, type: f.type, value: Number(f.value),
      maxDiscount: f.type === 'PERCENT' ? num(f.maxDiscount) : null, minSubtotal: num(f.minSubtotal),
      startsOn: f.startsOn || null, endsOn: f.endsOn || null, usageLimit: num(f.usageLimit), perUserLimit: num(f.perUserLimit) ?? 1, firstBookingOnly: f.firstBookingOnly,
    }),
    onSuccess: () => { setF(EMPTY); refresh(); },
  });
  const toggle = useMutation({ mutationFn: ({ id, active }) => setCouponActive(id, active), onSuccess: refresh });

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Coupons</h1>
      <p className="text-sm text-ink/60">A coupon takes money off the rental and delivery charge. It never reduces the security deposit, and tax is charged on what is left. Coupons cannot be deleted, only disabled, so old bookings keep their history. A cancelled booking gives its coupon use back.</p>

      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">New coupon</h2>
        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium">Code<input required minLength={3} maxLength={20} value={f.code} onChange={set('code')} className={`${field} uppercase`} placeholder="WELCOME10" /></label>
          <label className="text-sm font-medium">Type
            <select value={f.type} onChange={set('type')} className={field}><option value="PERCENT">Percent off</option><option value="FLAT">Flat rupees off</option></select></label>
          <label className="text-sm font-medium">{f.type === 'PERCENT' ? 'Percent (1-100)' : 'Rupees off'}
            <input required type="number" min="0.01" max={f.type === 'PERCENT' ? 100 : undefined} step="0.01" value={f.value} onChange={set('value')} className={field} /></label>
          {f.type === 'PERCENT' && <label className="text-sm font-medium">Maximum discount (Rs., optional)<input type="number" min="0.01" step="0.01" value={f.maxDiscount} onChange={set('maxDiscount')} className={field} /></label>}
          <label className="text-sm font-medium">Minimum rental + delivery (Rs.)<input type="number" min="0" step="0.01" value={f.minSubtotal} onChange={set('minSubtotal')} className={field} placeholder="0" /></label>
          <label className="text-sm font-medium">Valid from (optional)<input type="date" value={f.startsOn} onChange={set('startsOn')} className={field} /></label>
          <label className="text-sm font-medium">Valid until, whole day included (optional)<input type="date" value={f.endsOn} onChange={set('endsOn')} className={field} /></label>
          <label className="text-sm font-medium">Total uses allowed (blank = unlimited)<input type="number" min="1" value={f.usageLimit} onChange={set('usageLimit')} className={field} /></label>
          <label className="text-sm font-medium">Uses per customer<input type="number" min="1" max="100" value={f.perUserLimit} onChange={set('perUserLimit')} className={field} /></label>
          <label className="text-sm font-medium sm:col-span-2 lg:col-span-2">Description (for your reference)<input maxLength={200} value={f.description} onChange={set('description')} className={field} /></label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium"><input type="checkbox" checked={f.firstBookingOnly} onChange={set('firstBookingOnly')} className="h-4 w-4 accent-black" />First booking only</label>
          <div className="sm:col-span-2 lg:col-span-3">
            <ErrorNote error={create.error} />
            <button disabled={create.isPending} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">{create.isPending ? 'Saving…' : 'Create coupon'}</button>
          </div>
        </form>
      </Card>

      <ErrorNote error={error ?? toggle.error} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['Code', 'Discount', 'Rules', 'Used', 'Status', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {isPending && <tr><td colSpan={6} className="p-6 text-center text-ink/50">Loading…</td></tr>}
            {data?.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-ink/50">No coupons yet.</td></tr>}
            {data?.map((c) => (
              <tr key={c.id} className="border-t border-black/5 align-top">
                <td className="px-4 py-3 font-mono font-bold">{c.code}{c.description && <p className="font-sans text-xs font-normal text-ink/50">{c.description}</p>}</td>
                <td className="px-4 py-3">{describe(c)}</td>
                <td className="px-4 py-3 text-xs text-ink/70">
                  {Number(c.minSubtotal) > 0 && <p>Min {formatINR(c.minSubtotal)}</p>}
                  {c.startsAt && <p>From {formatWhen(c.startsAt)}</p>}
                  {c.endsAt && <p>Until {formatWhen(c.endsAt)}</p>}
                  <p>{c.perUserLimit} per customer{c.firstBookingOnly ? ', first booking only' : ''}</p>
                </td>
                <td className="px-4 py-3">{c.used}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                <td className="px-4 py-3">{c.active ? 'Active' : 'Disabled'}</td>
                <td className="px-4 py-3"><button disabled={toggle.isPending} onClick={() => toggle.mutate({ id: c.id, active: !c.active })} className="rounded-full border border-ink px-3 py-1 text-xs font-semibold">{c.active ? 'Disable' : 'Enable'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
