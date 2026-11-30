import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/** Links like /#faq do not scroll by themselves in a single-page app. Also returns to the top on every new page. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo?.(0, 0); return undefined; }
    let tries = 0;
    let timer;
    const go = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (tries++ < 20) timer = setTimeout(go, 100);    // the page chunk may still be loading
    };
    go();
    return () => clearTimeout(timer);
  }, [pathname, hash]);
  return null;
}

export default function AppLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <ScrollManager />
      <Navbar />
      {/* Keyed by path so every new page eases in instead of snapping. */}
      <main key={pathname} className="page-in">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
