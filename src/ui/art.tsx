import { useId } from 'react';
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
/** Small pictures for the Coach tiles. */
export function Art({ of }: { of: string }) {
  const a = useId(), b = useId();
  return <svg className="art" viewBox="0 0 80 72" aria-hidden="true"><defs><linearGradient id={a} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7DD3FC" /><stop offset="1" stopColor="#2563EB" /></linearGradient><linearGradient id={b} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FDE68A" /><stop offset="1" stopColor="#F59E0B" /></linearGradient></defs>
    {of === 'posture' && <><g fill={`url(#${a})`}><circle cx="42" cy="13" r="8" /><path d="M33 25q9-6 17 1 4 12-1 23H35q-5-12-2-24z" /><path d="M36 48h6l-1 20h-7zM43 48h6l2 20h-7z" /></g><path d="M40 2v68" stroke="#4ADE80" strokeWidth="2" strokeDasharray="3 3" /><path d="M20 12V4h8M60 12V4h-8M20 60v8h8M60 60v8h-8" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" /></>}
    {of === 'food' && <><path d="M10 34h60q-2 26-22 28H32Q12 60 10 34z" fill={`url(#${b})`} /><ellipse cx="40" cy="34" rx="30" ry="7" fill="#92400E" /><circle cx="29" cy="28" r="9" fill="#4ADE80" /><circle cx="43" cy="24" r="10" fill="#F87171" /><circle cx="56" cy="29" r="7" fill="#FDE68A" /><path d="M39 14q2-8 9-8-1 7-9 8z" fill="#22C55E" /></>}
    {of === 'social' && <><path d="M8 12h36q6 0 6 6v16q0 6-6 6H26L14 50V40H8q-6 0-6-6V18q0-6 6-6z" fill={`url(#${a})`} /><path d="M40 32h30q6 0 6 6v14q0 6-6 6h-4v9l-11-9H40q-6 0-6-6V38q0-6 6-6z" fill="#F472B6" /><g fill="#0B1020"><circle cx="18" cy="24" r="2.5" /><circle cx="33" cy="24" r="2.5" /><circle cx="48" cy="43" r="2.5" /><circle cx="62" cy="43" r="2.5" /></g><path d="M20 30q6 5 11 0M50 49q5 4 10 0" stroke="#0B1020" strokeWidth="2.5" fill="none" strokeLinecap="round" /></>}
    {of === 'goals' && <><path d="M4 66L30 24l14 22 8-11 24 31z" fill={`url(#${a})`} /><path d="M30 24l-9 15 6-3 4 5 5-6 2 2z" fill="#F5F6F8" /><path d="M30 24V4" stroke="#F5F6F8" strokeWidth="3" strokeLinecap="round" /><path d="M31 4l20 6-20 7z" fill="#A78BFA" /></>}
    {of === 'body' && <><path d="M22 36h36" stroke="#A6ABB6" strokeWidth="6" /><rect x="14" y="16" width="11" height="40" rx="4" fill={`url(#${a})`} /><rect x="55" y="16" width="11" height="40" rx="4" fill={`url(#${a})`} /><rect x="4" y="24" width="9" height="24" rx="4" fill={`url(#${b})`} /><rect x="67" y="24" width="9" height="24" rx="4" fill={`url(#${b})`} /></>}
    {of === 'breathe' && <><circle cx="40" cy="36" r="30" fill="none" stroke="#1D4ED8" strokeWidth="3" /><circle cx="40" cy="36" r="22" fill="none" stroke="#38BDF8" strokeWidth="3" /><circle cx="40" cy="36" r="13" fill={`url(#${a})`} /></>}
    {of === 'sleep' && <><path d="M50 8a28 28 0 1 0 16 42A24 24 0 0 1 50 8z" fill={`url(#${b})`} /><g fill="#7DD3FC"><path d="M64 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" /><circle cx="58" cy="34" r="2" /></g></>}
    {of === 'physique' && <><g fill={`url(#${a})`}><circle cx="40" cy="12" r="8" /><path d="M24 24h32q8 2 8 12l-2 14h-6l-2-14-3 12H29l-3-12-2 14h-6l-2-14q0-10 8-12z" /><path d="M30 50h9v20h-8zM41 50h9l-1 20h-8z" /></g><path d="M31 31q8 5 9 0 1 5 9 0M33 39h14M34 44h12" stroke="#0B1020" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M12 12V4h8M68 12V4h-8M12 60v8h8M68 60v8h-8" fill="none" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" /></>}
    {of === 'outfit' && <><path d="M28 14L8 26l7 13 9-4v31h32V35l9 4 7-13-20-12q-12 10-24 0z" fill="#F472B6" /><path d="M28 14q12 10 24 0l-3-4H31z" fill="#BE185D" /><path d="M24 48h32v6H24z" fill="#FBCFE8" /><path d="M66 48l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FDE68A" /></>}
    {of === 'voice' && <><rect x="30" y="6" width="20" height="36" rx="10" fill={`url(#${b})`} /><path d="M24 32q0 18 16 18t16-18M40 50v14M30 66h20" stroke="#A6ABB6" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M14 20v16M6 25v6M66 20v16M74 25v6" stroke="#A78BFA" strokeWidth="4" strokeLinecap="round" /></>}
    {of === 'chat' && <><path d="M40 2v8" stroke="#A6ABB6" strokeWidth="3" strokeLinecap="round" /><path d="M32 10h16l2 7H30z" fill="#1D4ED8" /><path d="M30 17h20l12 14-22 37-22-37z" fill={`url(#${a})`} /><path d="M20 34Q8 32 8 20M60 34q12-2 12-14" stroke="#FACC15" strokeWidth="6" fill="none" strokeLinecap="round" /><g fill="#0B1020"><circle cx="34" cy="31" r="3" /><circle cx="46" cy="31" r="3" /></g><path d="M34 39q6 6 12 0" stroke="#0B1020" strokeWidth="3" fill="none" strokeLinecap="round" /></>}
  </svg>;
}
