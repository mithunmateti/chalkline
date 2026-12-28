import type { Profile } from '../lib/types';
import { MIN_AGE } from '../lib/age';
import { Choice, Days, Field, Num } from './kit';
const LB = 2.20462;
export function BodyFields({ p, up, age = true }: { p: Profile; up: (x: Partial<Profile>) => void; age?: boolean }) {
  const imp = p.units === 'imperial', inches = Math.round(p.heightCm / 2.54);
  return <><Choice label="Units" value={p.units} options={[['metric', 'kg and cm'], ['imperial', 'lb and ft']]} onChange={(units) => up({ units })} />
    <div className="cols">{age && <Field label="Age"><Num value={p.age} min={MIN_AGE} max={100} onChange={(age) => up({ age })} /></Field>}{imp ? <><Field label="Feet"><Num value={Math.floor(inches / 12)} min={3} max={8} onChange={(f) => up({ heightCm: (f * 12 + (inches % 12)) * 2.54 })} /></Field><Field label="Inches"><Num value={inches % 12} max={11} onChange={(i) => up({ heightCm: (Math.floor(inches / 12) * 12 + i) * 2.54 })} /></Field></> : <Field label="Height (cm)"><Num value={Math.round(p.heightCm)} min={100} max={250} onChange={(heightCm) => up({ heightCm })} /></Field>}<Field label={`Weight (${imp ? 'lb' : 'kg'})`}><Num key={p.units} value={Math.round((imp ? p.weightKg * LB : p.weightKg) * 10) / 10} min={imp ? 55 : 25} max={imp ? 880 : 400} step={0.1} onChange={(w) => up({ weightKg: imp ? w / LB : w })} /></Field></div>
    <Choice label="Sex, for the calorie formula" value={p.sex} options={[['male', 'Male'], ['female', 'Female'], ['unspecified', 'Use the average']]} onChange={(sex) => up({ sex })} />
    <Choice label="How active are you?" value={p.activity} options={[[0, 'Mostly sitting'], [1, 'On my feet some'], [2, 'Active most days'], [3, 'Very active']]} onChange={(activity) => up({ activity })} />
    <Choice label="Weight aim" value={p.aim} options={[['lose', 'Lose slowly'], ['maintain', 'Stay the same'], ['gain', 'Gain slowly']]} onChange={(aim) => up({ aim })} />{p.aim === 'lose' && p.age < 18 && <p className="note">Under 18, your target stays at maintenance. Growing bodies need the fuel.</p>}
    <Days label="Training days" value={p.trainDays} onChange={(trainDays) => up({ trainDays })} /></>;
}
