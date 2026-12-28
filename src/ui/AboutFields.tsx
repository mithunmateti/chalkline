import { GENDERS } from '../lib/age';
import type { Profile } from '../lib/types';
import { Choice, Field } from './kit';

/** Gender and pronouns. Both can be skipped. */
export function AboutFields({ p, up }: { p: Profile; up: (x: Partial<Profile>) => void }) {
  return <><Choice label="Gender (optional)" value={p.gender ?? ''} options={GENDERS} onChange={(gender) => up({ gender, ...(p.sex === 'unspecified' && gender === 'woman' ? { sex: 'female' } : p.sex === 'unspecified' && gender === 'man' ? { sex: 'male' } : {}) })} />
    <Field label="Pronouns (optional)"><input maxLength={24} autoComplete="off" placeholder="they/them" value={p.pronouns ?? ''} onChange={(e) => up({ pronouns: e.target.value })} /></Field>
    <p className="small soft">Gender is never sent to an AI or your crew. If you connect an AI, it’s told your pronouns. Calories use a separate setting, which you can change.</p></>;
}
