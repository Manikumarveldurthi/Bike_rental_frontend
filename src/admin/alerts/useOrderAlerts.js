import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ackAlert, ackAllAlerts, pendingAlerts } from '../../api/admin';
import { alertSound } from './alertSound';

const KEY = ['admin', 'alerts', 'pending'];
const FLAG = 'pr_alert_sound';
const POLL_MS = 5000;

const readFlag = () => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } };
const writeFlag = (on) => { try { localStorage.setItem(FLAG, on ? '1' : '0'); } catch { /* private mode */ } };

/**
 * Order alerts for the admin panel. The server keeps the list of un-acknowledged alerts, so EVERY signed-in device (PC, phone) sees and
 * hears the same alerts, and acknowledging on one device stops the ring on the others at their next poll (within ~5 s).
 * "Sound on" is a per-device setting (stored in this browser).
 */
export function useOrderAlerts() {
  const qc = useQueryClient();
  const [soundOn, setSoundOn] = useState(readFlag);
  const [ready, setReady] = useState(() => alertSound.isReady());
  const { data } = useQuery({ queryKey: KEY, queryFn: pendingAlerts, refetchInterval: POLL_MS, refetchIntervalInBackground: true, retry: 1 });
  const pending = Array.isArray(data) ? data : [];
  const urgent = pending.some((a) => a.priority === 'HIGH');

  // Ring while anything urgent is waiting and this device has sound on.
  useEffect(() => {
    if (soundOn && urgent) alertSound.startRinging(); else alertSound.stopRinging();
  }, [soundOn, urgent]);
  useEffect(() => () => alertSound.stopRinging(), []);

  // One soft chime for each NEW low-urgency alert (alerts already waiting when the page opened stay quiet).
  const seen = useRef(null);
  useEffect(() => {
    if (!Array.isArray(data)) return;
    const ids = new Set(data.map((a) => a.id));
    if (seen.current && soundOn) {
      const fresh = data.filter((a) => !seen.current.has(a.id) && a.priority !== 'HIGH');
      if (fresh.length) alertSound.chime();
    }
    seen.current = ids;
  }, [data, soundOn]);

  // After a page reload the browser blocks sound again until the first tap anywhere.
  useEffect(() => {
    if (!soundOn || ready) return undefined;
    const unlock = () => { alertSound.unlock().then(setReady); };
    unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  }, [soundOn, ready]);

  // Flash the browser tab title so a hidden tab is noticeable.
  useEffect(() => {
    if (!pending.length) return undefined;
    const original = document.title;
    const label = `(${pending.length}) ${pending[0].title}`;
    let flip = false;
    const t = setInterval(() => { flip = !flip; document.title = flip ? label : original; }, 1000);
    return () => { clearInterval(t); document.title = original; };
  }, [pending.length, pending[0]?.title]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep a phone's screen awake while alerts are on (a locked screen stops the page, and the ring with it).
  useEffect(() => {
    if (!soundOn || !('wakeLock' in navigator)) return undefined;
    let lock = null;
    const acquire = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch { /* denied */ } };
    const onVisible = () => { if (document.visibilityState === 'visible') acquire(); };
    acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => { document.removeEventListener('visibilitychange', onVisible); lock?.release?.().catch(() => {}); };
  }, [soundOn]);

  const turnOn = useCallback(async () => {
    const ok = await alertSound.unlock();
    setReady(ok);
    writeFlag(true);
    setSoundOn(true);
    if (ok) alertSound.test();                 // an audible confirmation that the volume is fine
  }, []);
  const turnOff = useCallback(() => { writeFlag(false); setSoundOn(false); alertSound.stopRinging(); }, []);
  const testSound = useCallback(() => { alertSound.unlock().then((ok) => { setReady(ok); if (ok) alertSound.test(); }); }, []);

  const ack = useCallback(async (id) => {
    qc.setQueryData(KEY, (old = []) => old.filter((a) => a.id !== id));     // stop the ring at once; the poll reconciles
    try { await ackAlert(id); } finally { qc.invalidateQueries({ queryKey: KEY }); }
  }, [qc]);
  const ackAll = useCallback(async () => {
    qc.setQueryData(KEY, []);
    try { await ackAllAlerts(); } finally { qc.invalidateQueries({ queryKey: KEY }); }
  }, [qc]);

  return { pending, urgent, soundOn, ready, turnOn, turnOff, testSound, ack, ackAll };
}
