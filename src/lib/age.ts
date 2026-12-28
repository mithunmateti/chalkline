import type { Profile } from './types';
export const MIN_AGE = 13;
/** Under 18, a parent or guardian has to say yes on this device first. */
export const needsGuardian = (p: Pick<Profile, 'age' | 'guardian'>) => p.age < 18 && !p.guardian;
export const GENDERS: [NonNullable<Profile['gender']>, string][] = [['woman', 'Woman or girl'], ['man', 'Man or boy'], ['nonbinary', 'Non-binary'], ['other', 'Another gender'], ['', 'Rather not say']];
