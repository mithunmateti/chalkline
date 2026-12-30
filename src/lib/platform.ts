import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Data } from './types';
import { dueOn, isDone } from './score';
import { key } from './dates';
import { blockNow } from './screen';

interface DesktopBridge { lock(on: boolean): Promise<void> }
declare global { interface Window { desktop?: DesktopBridge } }
const FocusLock = registerPlugin<{ start(): Promise<void>; stop(): Promise<void> }>('FocusLock');

export const native = Capacitor.isNativePlatform();
export const desktop = typeof window !== 'undefined' ? window.desktop : undefined;
export const lockKind: 'desktop' | 'android' | 'ios' | 'browser' = desktop ? 'desktop' : native ? (Capacitor.getPlatform() as 'android' | 'ios') : 'browser';

/** Laptop: full-screen window over everything. Android: system screen pinning. Browser: full screen only. */
export async function lockScreen(on: boolean) {
  try {
    if (desktop) await desktop.lock(on);
    else if (native) await (on ? FocusLock.start() : FocusLock.stop());
    else if (on) await document.documentElement.requestFullscreen?.();
    else if (document.fullscreenElement) await document.exitFullscreen();
  } catch { /* The timer still runs if the system refuses the lock. */ }
}
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let installEvent: InstallEvent | null = null;
export const installed = () => native || !!desktop || matchMedia('(display-mode: standalone)').matches;
if (typeof window !== 'undefined') addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e as InstallEvent; dispatchEvent(new Event('installable')); });
export const canInstall = () => !!installEvent;
export async function install() { const e = installEvent; if (!e) return false; installEvent = null; await e.prompt(); return (await e.userChoice).outcome === 'accepted'; }
export async function allowReminders(): Promise<boolean> {
  if (native) return (await LocalNotifications.requestPermissions()).display === 'granted';
  if (!('Notification' in window)) return false;
  return (await Notification.requestPermission()) === 'granted';
}
/** Phones schedule with the system, so reminders arrive when the app is closed. */
export async function scheduleNative(d: Data) {
  if (!native) return;
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications });
  let id = 1;
  const list = d.habits.filter((h) => h.remind && !h.archived).flatMap((h) => h.days.map((w) => {
    const [hour, minute] = h.remind!.split(':').map(Number);
    return { id: id++, title: h.name, body: 'Time for this one.', schedule: { on: { weekday: w + 1, hour, minute }, allowWhileIdle: true } };
  }));
  if (list.length) await LocalNotifications.schedule({ notifications: list });
}
/** Android browsers only show notifications through the service worker, others allow both ways. */
export async function notify(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r?.active) await r.showNotification(title, { body, icon: './icon-192.png' }); else new Notification(title, { body }); } catch { /* The app still shows it on screen. */ }
}
/** Laptop and browser reminders fire while the app is open. Returns a stop function. */
export function watchReminders(get: () => Data) {
  if (native || !('Notification' in window)) return () => {};
  const sent = new Set<string>();
  const t = setInterval(() => {
    if (Notification.permission !== 'granted') return;
    const now = new Date(), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, d = get(), day = key();
    const b = blockNow(d, now);
    if (b && b.lock.from === hm && !sent.has(day + b.lock.id)) { sent.add(day + b.lock.id); notify(b.lock.name, 'Time to stay off your apps.'); }
    for (const h of dueOn(d, day)) {
      const k = `${day}${hm}${h.id}`;
      if (h.remind === hm && !sent.has(k) && !isDone(d, h, day)) { sent.add(k); notify(h.name, 'Time for this one.'); }
    }
  }, 15000);
  return () => clearInterval(t);
}
