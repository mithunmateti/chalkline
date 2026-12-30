/** The alarm sound, made on the device. The context has to be created by a tap, or browsers keep it silent. */
export function makeAlarm() {
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext, ctx = C ? new C() : null;
  let t: ReturnType<typeof setInterval> | undefined, loud = 0.15;
  const beep = () => {
    navigator.vibrate?.(400);
    if (!ctx) return;
    ctx.resume().catch(() => {});
    for (const [i, f] of [660, 880].entries()) {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + i * 0.22;
      o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.02); g.gain.linearRampToValueAtTime(0, at + 0.2);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.22);
    }
    loud = Math.min(0.8, loud + 0.05);
  };
  return { once: beep, ring: () => { if (!t) { beep(); t = setInterval(beep, 1000); } }, stop: () => { clearInterval(t); t = undefined; ctx?.close().catch(() => {}); } };
}
/** Keeps the screen on, and takes the lock again when the page comes back. Calls back with whether it worked. */
export function keepAwake(tell: (ok: boolean) => void) {
  let lock: WakeLockSentinel | undefined, on = true;
  const take = async () => { if (!on || document.visibilityState !== 'visible') return; try { const l = await navigator.wakeLock.request('screen'); if (!on) { l.release(); return; } lock = l; tell(true); } catch { if (on) tell(false); } };
  take(); document.addEventListener('visibilitychange', take);
  return () => { on = false; document.removeEventListener('visibilitychange', take); lock?.release().catch(() => {}); };
}
