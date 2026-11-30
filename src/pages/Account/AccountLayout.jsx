import { NavLink, Outlet } from 'react-router-dom';

const tabs = [['/account', 'Overview', true], ['/account/bookings', 'My bookings'], ['/account/saved', 'Saved bikes'], ['/account/payments', 'Payments'], ['/account/profile', 'Profile']];

export default function AccountLayout() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Account" className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-95 ${isActive ? 'bg-ink text-white shadow-lg shadow-black/20' : 'border border-line bg-white text-ink/70 hover:border-ink hover:text-ink'}`}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
