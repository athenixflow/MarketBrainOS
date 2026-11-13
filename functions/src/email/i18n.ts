// Email translation, the server-side twin of the app's i18n/core.ts: the English text is the key,
// a missing translation sends English, {placeholders} are filled after translation.
// Templates call `const et = emailT(d.lang)` and wrap every visible string: et('Reset your password.').
// Values passed into placeholders are inserted as-is: escape user data with esc() BEFORE passing it,
// exactly as the templates did before translation existed.
//
// Dictionaries are TypeScript modules (./locales/<lang>.ts) so they compile into lib/ with no build
// config change. scripts/email-i18n.test.ts fails the build if a wrapped string is missing from one.

import { LangCode, normaliseLanguage } from '../language';
import de from './locales/de';
import fr from './locales/fr';
import es from './locales/es';
import zh from './locales/zh';
import it from './locales/it';

export type Vars = Record<string, string | number>;
export type Et = (key: string, vars?: Vars) => string;

const DICTS: Record<Exclude<LangCode, 'en'>, Record<string, string>> = { de, fr, es, zh, it };

const stripContext = (key: string) => {
  const bar = key.indexOf('|');
  return bar > 0 && /^[a-z][a-z0-9-]*$/.test(key.slice(0, bar)) ? key.slice(bar + 1) : key;
};

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;

/** A translator for one email. Accepts a code, a stored name ("Spanish") or nothing (English). */
export const emailT = (lang: unknown): Et => {
  const code = normaliseLanguage(lang);
  const dict = code === 'en' ? null : DICTS[code];
  return (key, vars) => fill((dict && dict[key]) || stripContext(key), vars);
};

/** Marks a string defined outside a template (a shared list) so the completeness test sees it. */
export const emsg = <S extends string>(s: S): S => s;
