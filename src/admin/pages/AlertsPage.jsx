import { useQuery } from '@tanstack/react-query';
import { recentAlerts } from '../../api/admin';
import { formatWhen } from '../../utils/money';
import { Card, ErrorNote } from '../components/Ui';

export default function AlertsPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['admin', 'alerts', 'recent'], queryFn: recentAlerts, refetchInterval: 15000 });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Alerts</h1>
      <p className="text-sm text-ink/60">Everything that rang or chimed in the admin panel. Turn sound on in the left menu on every device that should ring (PC and phone). Press "Got it" on one device and it stops ringing on the others within a few seconds.</p>
      <ErrorNote error={error} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink/5 text-xs uppercase text-ink/50"><tr>{['When', 'Alert', 'Details', 'Status'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {isPending && <tr><td colSpan={4} className="p-6 text-center text-ink/50">Loading…</td></tr>}
            {data?.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-ink/50">No alerts yet. A new paid booking will appear here.</td></tr>}
            {data?.map((a) => (
              <tr key={a.id} className="border-t border-black/5 align-top">
                <td className="whitespace-nowrap px-4 py-3">{formatWhen(a.createdAt)}</td>
                <td className="px-4 py-3 font-semibold">{a.title}{a.priority === 'HIGH' && <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">rings</span>}</td>
                <td className="max-w-md px-4 py-3 text-ink/70">{a.body}</td>
                <td className="whitespace-nowrap px-4 py-3">{a.acknowledgedAt ? `Seen ${formatWhen(a.acknowledgedAt)}` : <b className="text-red-700">Waiting</b>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
