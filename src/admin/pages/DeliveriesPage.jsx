import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigation, Phone } from 'lucide-react';
import { assignDelivery, listDeliveries, listStaff, setDeliveryStatus } from '../../api/admin';
import { formatINR, formatWhen } from '../../utils/money';
import { Card, Chip, ErrorNote } from '../components/Ui';

/** mode="admin": owner board (assign + all actions). mode="staff": only the caller's own jobs. */
export default function DeliveriesPage({ mode = 'admin' }) {
  const qc = useQueryClient();
  const key = ['deliveries', mode];
  const { data, isPending, error } = useQuery({ queryKey: key, queryFn: () => listDeliveries(mode), refetchInterval: 30000 });
  const staff = useQuery({ queryKey: ['admin', 'staff'], queryFn: listStaff, enabled: mode === 'admin' });
  const [pick, setPick] = useState({});
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const status = useMutation({ mutationFn: ({ ref, to }) => setDeliveryStatus(mode, ref, to), onSuccess: refresh });
  const assign = useMutation({ mutationFn: assignDelivery, onSuccess: refresh });

  if (isPending) return <div className="h-40 animate-pulse rounded-2xl bg-ink/10" />;
  const activeStaff = (staff.data ?? []).filter((s) => s.enabled);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">{mode === 'staff' ? 'My deliveries' : 'Delivery board'}</h1>
      <ErrorNote error={error ?? status.error ?? assign.error} />
      {data?.length === 0 && <p className="text-ink/60">{mode === 'staff' ? 'Nothing assigned to you.' : 'No active deliveries.'}</p>}
      {data?.map((d) => (
        <Card key={d.reference}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-sm font-bold">{d.reference}</p>
              <p className="font-semibold">{d.bikeName}</p>
            </div>
            <Chip value={d.status} />
          </div>
          <div className="mt-3 grid gap-1 text-sm text-ink/70 sm:grid-cols-2">
            <p>{d.deliveryRequested ? 'Deliver' : 'Shop pickup'}: {formatWhen(d.pickup)}</p>
            <p>Return: {formatWhen(d.return)}</p>
            <p>{d.customerName} · <a href={`tel:${d.customerPhone}`} className="inline-flex items-center gap-1 font-semibold text-ink"><Phone size={13} aria-hidden="true" />{d.customerPhone}</a></p>
            <p>Balance due: {formatINR(d.balanceAmount)}</p>
            {d.address && <p className="sm:col-span-2">{d.address}{d.instructions ? ` — ${d.instructions}` : ''}</p>}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {d.mapsUrl && (
              <a href={d.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                <Navigation size={14} aria-hidden="true" /> Directions
              </a>
            )}
            {d.nextStatuses.map((s) => (
              <button key={s} disabled={status.isPending} onClick={() => status.mutate({ ref: d.reference, to: s })}
                className="rounded-full bg-brand px-4 py-2 text-sm font-semibold transition active:scale-95 disabled:opacity-50">
                {s.replaceAll('_', ' ')}
              </button>
            ))}
            {mode === 'admin' && ['CONFIRMED', 'ASSIGNED', 'FAILED_DELIVERY'].includes(d.status) && (
              <span className="flex items-center gap-2">
                <select aria-label={`Assign staff for ${d.reference}`} value={pick[d.reference] ?? d.staffUserId ?? ''}
                  onChange={(e) => setPick({ ...pick, [d.reference]: e.target.value })} className="rounded-lg border border-black/10 px-2 py-2 text-sm">
                  <option value="">Assign to…</option>
                  {activeStaff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                </select>
                <button disabled={!(pick[d.reference] ?? d.staffUserId) || assign.isPending}
                  onClick={() => assign.mutate({ reference: d.reference, staffUserId: Number(pick[d.reference] ?? d.staffUserId) })}
                  className="rounded-full border border-ink px-4 py-2 text-sm font-semibold disabled:opacity-40">Assign</button>
              </span>
            )}
            {d.staffName && <span className="text-sm text-ink/60">Staff: {d.staffName}</span>}
          </div>
        </Card>
      ))}
    </div>
  );
}
