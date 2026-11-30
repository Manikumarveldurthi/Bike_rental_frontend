import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { getDashboard } from '../../api/admin';
import { formatINR } from '../../utils/money';
import { Card, ErrorNote, Stat } from '../components/Ui';

export default function DashboardPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: getDashboard });
  if (isPending) return <div className="h-40 animate-pulse rounded-2xl bg-ink/10" />;
  if (error) return <ErrorNote error={error} />;
  const bikes = data.bikesByStatus;
  const max = Math.max(1, ...data.popularBikes.map((b) => b.bookings));
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold">Overview</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total revenue" value={formatINR(data.totalRevenue)} />
        <Stat label="This month" value={formatINR(data.monthRevenue)} />
        <Stat label="Today's bookings" value={data.todaysBookings} />
        <Stat label="Upcoming deliveries" value={data.upcomingDeliveries} />
        <Stat label="Active rentals" value={data.activeRentals} />
        <Stat label="Completed" value={data.completedRentals} />
        <Stat label="Customers" value={data.customers} />
        <Stat label="Bikes (active / maint.)" value={`${bikes.ACTIVE ?? 0} / ${bikes.MAINTENANCE ?? 0}`} />
      </div>
      {data.refundsRequired > 0 && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-800">
          {data.refundsRequired} payment(s) arrived after a reservation expired and need a refund.
        </p>
      )}
      <Card>
        <h2 className="mb-4 font-display font-bold">Most booked bikes</h2>
        {data.popularBikes.length === 0 && <p className="text-sm text-ink/50">No bookings yet.</p>}
        <ul className="space-y-3">
          {data.popularBikes.map((b) => (
            <li key={b.name}>
              <div className="flex justify-between text-sm"><span>{b.name}</span><span className="font-semibold">{b.bookings}</span></div>
              <div className="mt-1 h-2 rounded-full bg-ink/10">
                <motion.div className="h-2 origin-left rounded-full bg-brand" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                  style={{ width: `${(b.bookings / max) * 100}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
