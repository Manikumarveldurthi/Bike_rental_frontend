import { vi, test, expect } from 'vitest';
import { createAlertSound, RING_EVERY_MS } from '../admin/alerts/alertSound';

function fakeContext(state = 'suspended') {
  const ctx = {
    state, currentTime: 10, destination: {}, notes: 0,
    resume: vi.fn(async () => { ctx.state = 'running'; }),
    createOscillator: () => { ctx.notes += 1; return { type: '', frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }; },
    createGain: () => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() }),
  };
  return ctx;
}
function harness(ctx = fakeContext()) {
  let tick = null;
  const cleared = vi.fn();
  const vibrate = vi.fn();
  const setTimer = vi.fn((fn) => { tick = fn; return 1; });
  const sound = createAlertSound({ getContext: () => ctx, setTimer, clearTimer: cleared, vibrate });
  return { ctx, sound, vibrate, setTimer, cleared, fire: () => tick() };
}

test('sound is blocked until the owner taps, then unlock allows it', async () => {
  const h = harness();
  expect(h.sound.isReady()).toBe(false);
  expect(await h.sound.unlock()).toBe(true);
  expect(h.ctx.resume).toHaveBeenCalledTimes(1);
  expect(h.sound.isReady()).toBe(true);
});

test('ringing plays at once, repeats every interval, and vibrates', async () => {
  const h = harness();
  await h.sound.unlock();
  h.sound.startRinging();
  expect(h.ctx.notes).toBe(2);                              // ding + dong
  expect(h.setTimer).toHaveBeenCalledWith(expect.any(Function), RING_EVERY_MS);
  h.fire();
  expect(h.ctx.notes).toBe(4);
  expect(h.vibrate).toHaveBeenCalledWith([400, 150, 400]);
});

test('starting twice never stacks two loops, and stop really stops', async () => {
  const h = harness();
  await h.sound.unlock();
  h.sound.startRinging();
  h.sound.startRinging();
  expect(h.setTimer).toHaveBeenCalledTimes(1);
  expect(h.sound.isRinging()).toBe(true);
  h.sound.stopRinging();
  expect(h.cleared).toHaveBeenCalledTimes(1);
  expect(h.sound.isRinging()).toBe(false);
  h.sound.stopRinging();                                    // stopping when already stopped is harmless
  expect(h.cleared).toHaveBeenCalledTimes(1);
});

test('before the owner has tapped, ringing stays silent but starts sounding once unlocked', async () => {
  const h = harness();
  h.sound.startRinging();                                   // page reloaded: browser still blocks sound
  expect(h.ctx.notes).toBe(0);
  await h.sound.unlock();
  h.fire();                                                 // next tick of the loop
  expect(h.ctx.notes).toBe(2);
});

test('a reminder is one soft note, not a ring', async () => {
  const h = harness();
  await h.sound.unlock();
  h.sound.chime();
  expect(h.ctx.notes).toBe(1);
  expect(h.sound.isRinging()).toBe(false);
});

test('a browser without audio support does not crash anything', async () => {
  const sound = createAlertSound({ getContext: () => null, setTimer: vi.fn(() => 1), clearTimer: vi.fn(), vibrate: vi.fn() });
  expect(await sound.unlock()).toBe(false);
  expect(() => { sound.startRinging(); sound.chime(); sound.test(); sound.stopRinging(); }).not.toThrow();
});
