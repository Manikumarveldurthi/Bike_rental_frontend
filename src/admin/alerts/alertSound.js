/**
 * The "new order" ring. The sound is generated in the browser (no audio file to download or block), as a two-note "ding-dong" that
 * repeats every couple of seconds until stopped, plus a vibration on phones that support it.
 * Browsers only allow sound after the person has tapped something on the page, so the owner must press "Turn on order alerts"
 * once (and tap anywhere after a page reload). Everything environment-specific is injectable so this is unit-tested without a browser.
 */
export const RING_EVERY_MS = 2400;

const defaultContext = () => {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  return Ctx ? new Ctx() : null;
};
const defaultVibrate = (pattern) => { try { globalThis.navigator?.vibrate?.(pattern); } catch { /* not supported */ } };

export function createAlertSound({
  getContext = defaultContext,
  setTimer = (fn, ms) => setInterval(fn, ms),
  clearTimer = (t) => clearInterval(t),
  vibrate = defaultVibrate,
} = {}) {
  let ctx = null;
  let timer = null;

  const ensure = () => { if (!ctx) ctx = getContext(); return ctx; };

  function tone(freq, start, duration, peak) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(start);
    o.stop(start + duration + 0.05);
  }

  const canPlay = () => !!ctx && ctx.state === 'running';

  function dingDong() {
    if (!canPlay()) return;                      // not unlocked yet: stay silent, the next tick plays once the owner has tapped
    const t = ctx.currentTime;
    tone(988, t, 0.45, 0.9);
    tone(740, t + 0.5, 0.65, 0.9);
    vibrate([400, 150, 400]);
  }

  return {
    /** Call from a click/tap handler. Resolves true when sound is allowed. */
    async unlock() {
      try {
        const c = ensure();
        if (!c) return false;
        if (c.state !== 'running') await c.resume();
        return c.state === 'running';
      } catch { return false; }
    },
    isReady: () => canPlay(),
    startRinging() {
      if (timer) return;                         // already ringing: never stack two loops
      dingDong();
      timer = setTimer(dingDong, RING_EVERY_MS);
    },
    stopRinging() {
      if (timer) { clearTimer(timer); timer = null; }
    },
    isRinging: () => !!timer,
    /** One soft note for low-urgency alerts (reminders). */
    chime() {
      if (!canPlay()) return;
      tone(880, ctx.currentTime, 0.5, 0.5);
      vibrate([200]);
    },
    test() { dingDong(); },
  };
}

export const alertSound = createAlertSound();
