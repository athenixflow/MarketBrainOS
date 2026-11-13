// The interface translation engine (docs/superpowers/specs/2026-11-13-multilingual-design.md, stage 2).
//
// HOW TEXT IS TRANSLATED: the English text IS the key. Code writes `t('Token balance')`; each language's
// dictionary maps that English string to its translation. Anything a dictionary lacks shows in English,
// so a half-converted screen degrades to English instead of breaking. scripts/i18n.test.ts fails the
// build if any string wrapped in t()/tp()/msg()/<T> is missing from a language.
//
// Placeholders are {name}: t('{n} tokens left', { n: 5 }). Translations must keep every placeholder.
// When one English string needs two translations (e.g. "Free" the plan vs "Free" the price), prefix a
// context: t('plan|Free'). The context is stripped when English is shown.
//
// This module holds the active language and dictionary in one place, so non-React code (exports, PDF,
// services' error messages) translates with the same `t` the components use.

import { LangCode, normaliseLanguage } from '../config/languages';

export type Vars = Record<string, string | number>;
export type Dict = Record<string, string>;

let current: LangCode = 'en';
let dict: Dict = {};
const listeners = new Set<() => void>();

export const getLang = (): LangCode => current;

const stripContext = (key: string) => {
  const bar = key.indexOf('|');
  return bar > 0 && /^[a-z][a-z0-9-]*$/.test(key.slice(0, bar)) ? key.slice(bar + 1) : key;
};

export const interpolate = (text: string, vars?: Vars): string =>
  vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;

/** Translate an English source string into the active language. */
export const t = (key: string, vars?: Vars): string => {
  const hit = current === 'en' ? undefined : dict[key];
  return interpolate(hit ?? stripContext(key), vars);
};

/** Singular/plural pick by count, then translate. `{n}` is filled with the count. */
export const tp = (one: string, other: string, n: number, vars?: Vars): string =>
  t(n === 1 ? one : other, { n: formatNumber(n), ...vars });

/** Marks a string for translation where it is DEFINED (config lists) and is translated where SHOWN. */
export const msg = <S extends string>(s: S): S => s;

// --- loading ---------------------------------------------------------------------------------------

// The loader is registered by ./loader (Vite's import.meta.glob), kept out of this module so build-time
// tests can import the engine under plain Node.
let loadDictionary: (lang: LangCode) => Promise<Dict> = async () => ({});
export const setDictionaryLoader = (fn: (lang: LangCode) => Promise<Dict>) => { loadDictionary = fn; };
/** For tests: install a dictionary directly. */
export const __setForTest = (lang: LangCode, d: Dict) => { current = lang; dict = d; };

let loadSeq = 0;
/** Switches the active language. Resolves once its dictionary is in place. */
export const setActiveLanguage = async (value: unknown): Promise<void> => {
  const lang = normaliseLanguage(value);
  if (lang === current && (lang === 'en' || Object.keys(dict).length)) return;
  const seq = ++loadSeq;
  let next: Dict = {};
  try { next = await loadDictionary(lang); } catch (e) { console.warn('i18n: dictionary failed to load', e); }
  if (seq !== loadSeq) return; // a later switch won
  current = lang;
  dict = next;
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  listeners.forEach((l) => l());
};

export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

// --- formatting ------------------------------------------------------------------------------------

const LOCALE: Record<LangCode, string> = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', zh: 'zh-CN', it: 'it-IT' };
export const locale = (): string => LOCALE[current];

export const formatNumber = (n: number, opts?: Intl.NumberFormatOptions): string => {
  try { return new Intl.NumberFormat(locale(), opts).format(n); } catch { return String(n); }
};

export const formatDate = (d: Date | string | number, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string => {
  const date = d instanceof Date ? d : new Date(d);
  if (isNaN(date.getTime())) return '';
  try { return new Intl.DateTimeFormat(locale(), opts).format(date); } catch { return date.toDateString(); }
};
