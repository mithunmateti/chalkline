import { Component, type ReactNode, useEffect, useRef } from 'react';
import { ChartLine, Dumbbell, Flag, LayoutGrid, ListChecks, MessageCircle, PersonStanding, Settings as Cog, Timer, Users, Utensils } from 'lucide-react';
import { useStore } from './lib/store';
import { scheduleNative, watchReminders } from './lib/platform';
import { keepSynced } from './lib/sync';
import { Head, Toaster, go, useNav } from './ui/kit';
import { Today } from './screens/Today'; import { Train } from './screens/Train'; import { Food } from './screens/Food'; import { Coach } from './screens/Coach'; import { Posture } from './screens/Posture'; import { Focus } from './screens/Focus'; import { Goals } from './screens/Goals'; import { Friends } from './screens/Friends'; import { Progress } from './screens/Progress'; import { Settings } from './screens/Settings'; import { Start } from './screens/Start';

const PAGES = [['today', 'Today', ListChecks, Today], ['train', 'Train', Dumbbell, Train], ['food', 'Food', Utensils, Food], ['coach', 'Coach', MessageCircle, Coach], ['goals', 'Goals', Flag, Goals], ['focus', 'Focus', Timer, Focus], ['posture', 'Posture', PersonStanding, Posture], ['friends', 'Friends', Users, Friends], ['progress', 'Progress', ChartLine, Progress], ['setup', 'Settings', Cog, Settings]] as const;
const HUE: Record<string, string> = { today: 'ultra', train: 'body', food: 'people', coach: 'looks', goals: 'work', focus: 'ultra', posture: 'mind', friends: 'people', progress: 'work', setup: 'ultra', more: 'ultra' };
const HINT: Record<string, string> = { goals: 'Targets with a date', focus: 'Lock the screen and work', posture: 'Check your alignment', friends: 'Rankings and challenges', progress: 'Scores, streaks and weight', setup: 'Profile, AI, sync, backup' };
const More = () => <><Head title="More" /><ul className="bands">{PAGES.slice(4).map(([id, l, I]) => <li key={id}><button className={`pick c-${id === 'setup' ? 'mind' : id === 'focus' ? 'body' : id === 'progress' ? 'looks' : HUE[id]}`} onClick={() => go(id)}><I size={24} aria-hidden="true" /><span><strong>{l}</strong><br /><span className="small">{HINT[id]}</span></span></button></li>)}</ul></>;
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } render() { return this.state.bad ? <div className="stack"><h1>This page stopped working</h1><p>Your log is safe. Reload to carry on.</p><button className="btn main" style={{ justifySelf: 'start' }} onClick={() => location.reload()}>Reload</button></div> : this.props.children; } }
export function App() {
  const at = useNav((s) => s.at), d = useStore((s) => s.data), main = useRef<HTMLElement>(null), first = useRef(true);
  useEffect(() => { const f = () => useNav.setState({ at: location.hash.slice(1) || 'today' }); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: dark)'), f = () => { document.documentElement.dataset.theme = d.theme === 'auto' ? (m.matches ? 'dark' : 'light') : d.theme; }; f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [d.theme]);
  useEffect(() => watchReminders(() => useStore.getState().data), []);
  useEffect(() => keepSynced(), []);
  useEffect(() => { scheduleNative(useStore.getState().data).catch(() => {}); }, [d.habits]);
  useEffect(() => { if (first.current) { first.current = false; return; } scrollTo(0, 0); main.current?.focus(); }, [at]);
  if (!d.profile) return <><Start /><Toaster /></>;
  const page = PAGES.find((p) => p[0] === at), Screen = page ? page[3] : at === 'more' ? More : Today, inMore = at === 'more' || PAGES.slice(4).some((p) => p[0] === at);
  return <div className="app"><nav className="nav" aria-label="Main"><div className="brand display"><svg width="18" height="30" viewBox="0 0 18 30" aria-hidden="true"><path d="M8 0h2v10H8z" fill="currentColor" /><path d="M1 10h16l-3 8-5 12-5-12z" fill="var(--people)" /></svg>Chalkline</div>{PAGES.map(([id, l, I]) => <button key={id} className={`c-${HUE[id]}`} aria-current={id === at ? 'page' : undefined} onClick={() => go(id)}><I size={20} aria-hidden="true" />{l}</button>)}</nav>
    <main ref={main} tabIndex={-1} className={`c-${HUE[at] ?? 'ultra'}`}><Guard key={at}><Screen /></Guard></main>
    <nav className="bottom" aria-label="Main">{PAGES.slice(0, 4).map(([id, l, I]) => <button key={id} className={`c-${HUE[id]}`} aria-current={id === at ? 'page' : undefined} onClick={() => go(id)}><I size={21} aria-hidden="true" />{l}</button>)}<button className="c-ultra" aria-current={inMore ? 'page' : undefined} onClick={() => go('more')}><LayoutGrid size={21} aria-hidden="true" />More</button></nav><Toaster /></div>;
}
