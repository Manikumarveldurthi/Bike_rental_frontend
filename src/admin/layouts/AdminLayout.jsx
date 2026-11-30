import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import OrderAlerts from '../alerts/OrderAlerts';

const adminLinks = [
  ['/admin', 'Dashboard'], ['/admin/deliveries', 'Deliveries'], ['/admin/bookings', 'Bookings'], ['/admin/alerts', 'Alerts'],
  ['/admin/models', 'Bike models'], ['/admin/bikes', 'Bikes'], ['/admin/staff', 'Staff'],
  ['/admin/finance', 'Finance'], ['/admin/refunds', 'Refunds'], ['/admin/reviews', 'Reviews'], ['/admin/coupons', 'Coupons'], ['/admin/notifications', 'Notifications'], ['/admin/settings', 'Settings'],
];

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const isAdmin = user.roles.includes('ADMIN');
  const links = isAdmin ? adminLinks : [['/staff', 'My deliveries']];
  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[14rem_1fr]">
      <aside className="bg-ink p-4 text-white md:min-h-screen">
        <p className="mb-4 font-display text-lg font-bold">Pondy Rides <span className="text-brand">{isAdmin ? 'Admin' : 'Staff'}</span></p>
        <nav className="flex gap-2 overflow-x-auto md:flex-col" aria-label="Admin">
          <Link to="/" className="whitespace-nowrap rounded-lg border border-white/20 px-3 py-2 text-sm font-semibold text-brand hover:bg-white/10">
            ← Home
          </Link>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/admin'}
              className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand text-ink' : 'text-white/70 hover:bg-white/10'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        {isAdmin && <OrderAlerts />}
        <button onClick={signOut} className="mt-6 text-sm text-white/60 hover:text-brand">Sign out</button>
      </aside>
      <main className="min-w-0 p-4 sm:p-8"><Outlet /></main>
    </div>
  );
}
