import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createUnit, listModels, listUnits, setBikeStatus } from '../../api/admin';
import { Card, Chip, ErrorNote } from '../components/Ui';

export default function BikesPage() {
  const qc = useQueryClient();
  const units = useQuery({ queryKey: ['admin', 'bikes'], queryFn: listUnits });
  const models = useQuery({ queryKey: ['models'], queryFn: listModels });
  const [modelId, setModelId] = useState('');
  const [reg, setReg] = useState('');
  const [notice, setNotice] = useState('');
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'bikes'] });
  const add = useMutation({ mutationFn: createUnit, onSuccess: () => { setReg(''); refresh(); } });
  const status = useMutation({
    mutationFn: ({ id, s }) => setBikeStatus(id, s),
    onSuccess: (r) => { setNotice(r.upcomingBookingsAffected ? `${r.upcomingBookingsAffected} upcoming booking(s) use this bike. Reassign them.` : ''); refresh(); },
  });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Bikes</h1>
      <ErrorNote error={units.error ?? add.error ?? status.error} />
      {notice && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{notice}</p>}
      <Card>
        <form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); add.mutate({ modelId: Number(modelId), registrationNo: reg }); }}>
          <select aria-label="Model" required value={modelId} onChange={(e) => setModelId(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm">
            <option value="">Model…</option>
            {models.data?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <input aria-label="Registration number" required maxLength={20} placeholder="Registration no." value={reg} onChange={(e) => setReg(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
          <button disabled={add.isPending} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Add bike</button>
        </form>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['Model', 'Registration', 'Status', 'Change'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {units.data?.map((u) => (
              <tr key={u.id} className="border-t border-black/5">
                <td className="px-4 py-3">{u.modelName}</td>
                <td className="px-4 py-3 font-mono">{u.registrationNo}</td>
                <td className="px-4 py-3"><Chip value={u.status} /></td>
                <td className="px-4 py-3">
                  <select aria-label={`Status of ${u.registrationNo}`} value={u.status} onChange={(e) => status.mutate({ id: u.id, s: e.target.value })} className="rounded-lg border border-black/10 px-2 py-1.5">
                    {['ACTIVE', 'MAINTENANCE', 'RETIRED'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="text-xs text-ink/50">Model editing, pricing, images and date blocks are API-ready; their screens come next.</p>
    </div>
  );
}
