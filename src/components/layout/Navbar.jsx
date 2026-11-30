import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Bike, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/** Where an owner/staff member goes to get back to their console from the public site. */
const consoleLink = (user) => (!user ? null
  : user.roles.includes('ADMIN') ? { to: '/admin', label: 'Admin dashboard' }
    : user.roles.includes('STAFF') ? { to: '/staff', label: 'My deliveries' } : null);

const links = [
  { to: '/bikes', label: 'Bikes' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/#faq', label: 'FAQ' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, signOut } = useAuth();
  const consoleNav = consoleLink(user);

  // The bar tightens and gains a shadow once the page moves, like the Uber / Rapido headers.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`on-dark sticky top-0 z-50 border-b bg-ink/90 backdrop-blur-xl transition-all duration-300 ${scrolled ? 'border-white/10 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)]' : 'border-transparent'}`}>
      <nav className={`mx-auto flex max-w-[83rem] items-center justify-between px-4 transition-all duration-300 sm:px-6 ${scrolled ? 'h-14' : 'h-16'}`} aria-label="Main">
        <Link to="/" className="group flex items-center gap-2.5 font-display text-lg font-bold text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-ink transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"><Bike size={20} aria-hidden="true" /></span>
          Pondy Rides
        </Link>
        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <NavLink key={l.label} to={l.to} className="nav-link">{l.label}</NavLink>
          ))}
          {user ? (
            <>
              {consoleNav && <Link to={consoleNav.to} className="text-sm font-semibold text-brand hover:underline">{consoleNav.label}</Link>}
              <Link to="/account" className="nav-link">My account</Link>
              <button onClick={signOut} className="nav-link">Sign out</button>
            </>
          ) : (
            <Link to="/login" className="nav-link">Sign in</Link>
          )}
          <Link to="/bikes" className="btn btn-primary btn-sm">Rent a bike</Link>
        </div>
        <button className="grid h-10 w-10 place-items-center rounded-full text-white transition active:scale-90 hover:bg-white/10 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="border-t border-white/10 bg-ink px-4 pb-6 pt-2 md:hidden"
          >
            {links.map((l, i) => (
              <motion.div key={l.label} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.05 }}>
                <Link to={l.to} onClick={() => setOpen(false)} className="flex items-center justify-between border-b border-white/10 py-4 font-display text-2xl font-bold text-white">
                  {l.label} <ArrowRight size={20} className="text-brand" aria-hidden="true" />
                </Link>
              </motion.div>
            ))}
            {consoleNav && <Link to={consoleNav.to} onClick={() => setOpen(false)} className="block py-3 text-lg font-semibold text-brand">{consoleNav.label}</Link>}
            <div className="flex gap-6 py-4 text-base font-semibold text-white/80">
              {user ? (
                <>
                  <Link to="/account" onClick={() => setOpen(false)} className="hover:text-brand">My account</Link>
                  <button onClick={() => { setOpen(false); signOut(); }} className="hover:text-brand">Sign out</button>
                </>
              ) : (
                <Link to="/login" onClick={() => setOpen(false)} className="hover:text-brand">Sign in</Link>
              )}
            </div>
            <Link to="/bikes" onClick={() => setOpen(false)} className="btn btn-primary btn-lg btn-block">Rent a bike</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
