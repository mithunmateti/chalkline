import { useId } from 'react';
import { Dumbbell, Flag, type LucideIcon, MessageCircle, MessagesSquare, Mic, Moon, PersonStanding, ScanLine, Shirt, Utensils, Wind } from 'lucide-react';
import { RANKS } from '../lib/rank';

/** A plumb bob cut like a gem. The setting around it grows with the level. */
export function Badge({ level, size = 44, glow = false }: { level: number; size?: number; glow?: boolean }) {
  const id = useId(), c = RANKS[level - 1].color, mix = (n: number, w = '#000') => `color-mix(in srgb, ${c} ${n}%, ${w})`;
  return <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
    <defs><radialGradient id={id}><stop stopColor={c} stopOpacity=".5" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient></defs>
    {glow && <circle cx="100" cy="104" r="100" fill={`url(#${id})`} />}
    {level >= 9 && <g stroke={mix(80)} strokeWidth="4" strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => <line key={i} x1="100" y1="6" x2="100" y2="16" transform={`rotate(${i * 30} 100 104)`} />)}</g>}
    {level >= 6 && <g fill="#3B4256" stroke="#596178" strokeWidth="3" strokeLinejoin="round"><path d="M30 74L8 60l4 40 22 16zM170 74l22-14-4 40-22 16z" />{level >= 8 && <path d="M36 128l-18 2 14 26 20-4zM164 128l18 2-14 26-20-4z" />}</g>}
    {level >= 3 && <path d="M100 20l72 40v84l-72 42-72-42V60z" fill="#1B1F2C" stroke="#596178" strokeWidth={level >= 5 ? 10 : 5} strokeLinejoin="round" />}
    {level >= 5 && <path d="M100 32l61 34v72l-61 36-61-36V66z" fill="none" stroke={mix(55)} strokeWidth="2.5" />}
    {level === 2 && <circle cx="100" cy="104" r="80" fill="#1B1F2C" stroke="#4A5168" strokeWidth="4" />}
    <path d="M100 22v24" stroke={mix(60, '#fff')} strokeWidth="4" /><path d="M84 46h32l4 18H80z" fill={mix(55)} /><path d="M84 46h16v18H80z" fill={mix(75)} />
    <path d="M80 64l-22 26 42 78z" fill={mix(62)} /><path d="M120 64l22 26-42 78z" fill={mix(42)} /><path d="M80 64h40l-6 28H86z" fill={mix(70, '#fff')} /><path d="M86 92h28l-14 76z" fill={c} /><path d="M80 64l6 28-28-2z" fill={mix(85)} /><path d="M120 64l-6 28 28-2z" fill={mix(58)} />
    {level >= 4 && <path d="M58 90l28 2 14 76M142 90l-28 2-14 76" fill="none" stroke={mix(45, '#fff')} strokeWidth="2" strokeLinejoin="round" />}
  </svg>;
}
const ICONS: Record<string, LucideIcon> = { body: Dumbbell, food: Utensils, posture: PersonStanding, outfit: Shirt, physique: ScanLine, voice: Mic, chat: MessageCircle, social: MessagesSquare, breathe: Wind, sleep: Moon, goals: Flag };
/** One line icon for each Coach row. */
export function Art({ of }: { of: string }) {
  const I = ICONS[of] ?? MessageCircle;
  return <span className="art" aria-hidden="true"><I size={20} strokeWidth={1.75} /></span>;
}
