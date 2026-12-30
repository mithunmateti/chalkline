import { Component, type ReactNode, useEffect, useRef } from 'react';
import { Activity, ChartColumn, Dumbbell, Flag, Focus as FocusIcon, House, MessageCircle, PersonStanding, Settings as Cog, Trophy, Users, Utensils } from 'lucide-react';
import { useStore } from './lib/store';
import { notify, scheduleNative, watchReminders } from './lib/platform';
import { openUntil } from './lib/screen';
import { keepSynced } from './lib/sync';
import { PARENT, Toaster, go, toast, useNav } from './ui/kit';
import { Today } from './screens/Today'; import { Train } from './screens/Train'; import { Food } from './screens/Food'; import { Chat, Coach } from './screens/Coach'; import { Posture } from './screens/Posture'; import { Focus } from './screens/Focus'; import { Goals } from './screens/Goals'; import { Friends } from './screens/Friends'; import { Progress } from './screens/Progress'; import { Rank } from './screens/Rank'; import { Outfit, Physique } from './screens/PhotoTool'; import { Voice } from './screens/Voice'; import { Breathe } from './screens/Breathe'; import { Body } from './screens/Body'; import { Settings } from './screens/Settings'; import { Start } from './screens/Start'; import { Guardian } from './screens/Guardian';
import { Badge } from './ui/art';
import { Intro } from './ui/Intro';
import { needsGuardian } from './lib/age';

const TABS = [['today', 'Today', House], ['coach', 'Coach', MessageCircle], ['train', 'Workout', Dumbbell], ['focus', 'Focus', FocusIcon], ['friends', 'Crew', Users]] as const;
const REST = [['body', 'Body plan', Activity], ['food', 'Food', Utensils], ['posture', 'Posture', PersonStanding], ['goals', 'Goals', Flag], ['rank', 'Rank', Trophy], ['progress', 'Progress', ChartColumn], ['setup', 'Settings', Cog]] as const;
const SCREENS: Record<string, () => ReactNode> = { today: Today, train: Train, focus: Focus, coach: Coach, friends: Friends, food: Food, posture: Posture, outfit: Outfit, physique: Physique, voice: Voice, breathe: Breathe, body: Body, goals: Goals, rank: Rank, progress: Progress, setup: Settings, chat: Chat };
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } render() { return this.state.bad ? <div className="stack" style={{ paddingTop: 32 }}><h1>This page stopped working</h1><p>Your log is safe. Reload to carry on.</p><button className="btn main" style={{ justifySelf: 'start' }} onClick={() => location.reload()}>Reload</button></div> : this.props.children; } }
export function App() {
  const at = useNav((s) => s.at), d = useStore((s) => s.data), main = useRef<HTMLElement>(null), first = useRef(true);
  useEffect(() => { const f = () => useNav.setState({ at: location.hash.slice(1) || 'today' }); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => watchReminders(() => useStore.getState().data), []);
  useEffect(() => keepSynced(), []);
  // Earned screen time running out. A page in the background can be slowed down, so this may come late.
  useEffect(() => { const until = openUntil(useStore.getState().data); if (!until) return; const t = setTimeout(() => { toast('Your screen time is up'); notify('Your screen time is up', 'Close the app and come back.'); }, until - Date.now()); return () => clearTimeout(t); }, [d.earned]);
  useEffect(() => { scheduleNative(useStore.getState().data).catch(() => {}); }, [d.habits, d.easy]);
  useEffect(() => { if (first.current) { first.current = false; return; } scrollTo(0, 0); main.current?.focus(); }, [at]);
  if (!d.profile) return <><Intro /><Start /><Toaster /></>;
  if (needsGuardian(d.profile)) return <><Intro /><Guardian /><Toaster /></>;
  const here = SCREENS[at] ? at : 'today', Screen = SCREENS[here], tab = PARENT[here] ?? here;
  const item = ([id, l, I]: (typeof TABS)[number] | (typeof REST)[number], on: string) => <button key={id} aria-current={id === on ? 'page' : undefined} onClick={() => go(id)}><I size={21} strokeWidth={1.8} aria-hidden="true" />{l}</button>;
  return <div className="app"><Intro /><nav className="nav" aria-label="Main"><div className="brand"><Badge level={7} size={34} />Chalkline</div>{TABS.map((t) => item(t, ['chat', 'outfit', 'physique', 'voice', 'breathe'].includes(here) ? 'coach' : here))}<hr />{REST.map((t) => item(t, here))}</nav>
    <main ref={main} tabIndex={-1}><Guard key={here}><Screen /></Guard></main>
    <nav className="bottom" aria-label="Main">{TABS.map((t) => item(t, tab))}</nav><Toaster /></div>;
}
