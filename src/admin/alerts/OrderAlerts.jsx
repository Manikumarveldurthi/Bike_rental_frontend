import { Link } from 'react-router-dom';
import { Bell, BellOff } from 'lucide-react';
import { useOrderAlerts } from './useOrderAlerts';

/** Sidebar switch + the full-width alert banner. Rendered once, in the admin layout, for the owner only. */
export default function OrderAlerts() {
  const a = useOrderAlerts();
  const shown = a.pending.slice(0, 3);
  const more = a.pending.length - shown.length;

  return (
    <>
      <div className="mt-4 rounded-xl border border-white/15 p-3 text-sm">
        {!a.soundOn ? (
          <>
            <button type="button" onClick={a.turnOn} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 font-semibold text-ink">
              <Bell size={16} aria-hidden="true" /> Turn on order alerts
            </button>
            <p className="mt-2 text-xs text-white/60">Rings on this device when a new booking arrives. Keep this page open.</p>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 font-semibold text-emerald-300"><Bell size={16} aria-hidden="true" /> Order alerts ON</p>
            {!a.ready && (
              <button type="button" onClick={a.testSound} className="mt-2 w-full rounded-lg bg-amber-400 px-3 py-2 font-semibold text-ink">Tap to enable sound</button>
            )}
            <div className="mt-2 flex gap-3 text-xs text-white/70">
              <button type="button" onClick={a.testSound} className="underline">Test sound</button>
              <button type="button" onClick={a.turnOff} className="flex items-center gap-1 underline"><BellOff size={12} aria-hidden="true" /> Turn off</button>
            </div>
          </>
        )}
      </div>

      {a.pending.length > 0 && (
        <div role="alert" aria-live="assertive"
          className={`fixed inset-x-0 top-0 z-50 max-h-[70vh] overflow-y-auto p-3 shadow-2xl sm:left-auto sm:right-4 sm:top-4 sm:w-[26rem] sm:rounded-2xl ${a.urgent ? 'bg-red-600 text-white' : 'bg-amber-400 text-ink'}`}>
          <ul className="space-y-3">
            {shown.map((x) => (
              <li key={x.id} className="rounded-xl bg-black/15 p-3">
                <p className="font-display text-lg font-extrabold leading-tight">{x.title}</p>
                <p className="mt-1 text-sm opacity-95">{x.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => a.ack(x.id)} className="min-h-[44px] rounded-full bg-white px-5 py-2 text-sm font-bold text-ink">Got it</button>
                  {x.reference && <Link to="/admin/bookings" className="text-sm font-semibold underline">Open bookings</Link>}
                </div>
              </li>
            ))}
          </ul>
          {more > 0 && <p className="mt-2 text-sm font-semibold">+ {more} more waiting</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {a.pending.length > 1 && <button type="button" onClick={a.ackAll} className="min-h-[44px] rounded-full border-2 border-current px-4 py-2 text-sm font-bold">Got it - all {a.pending.length}</button>}
            {!a.soundOn && a.urgent && <button type="button" onClick={a.turnOn} className="min-h-[44px] rounded-full border-2 border-current px-4 py-2 text-sm font-bold">Turn on sound</button>}
          </div>
        </div>
      )}
    </>
  );
}
