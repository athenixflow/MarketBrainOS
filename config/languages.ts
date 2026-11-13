// The languages MarketBrain OS offers. Mirrors functions/src/language.ts (the client cannot import from
// functions/); scripts/language.test.ts fails the build if the two drift.

export type LangCode = 'en' | 'de' | 'fr' | 'es' | 'zh' | 'it';

/** Each language under its own name, which is how people look for it in a list. */
export const LANGUAGES: ReadonlyArray<{ code: LangCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'zh', label: '中文（简体）' },
  { code: 'it', label: 'Italiano' },
];

const CODES = LANGUAGES.map((l) => l.code) as string[];

const NAME_TO_CODE: Record<string, LangCode> = {
  english: 'en', german: 'de', deutsch: 'de', french: 'fr', 'français': 'fr', francais: 'fr',
  spanish: 'es', 'español': 'es', espanol: 'es', chinese: 'zh', '中文': 'zh', italian: 'it', italiano: 'it',
};

// --- language in the address (stage 3) ---------------------------------------------------------------
// English lives at the plain path (/pricing); every other language under its code (/de/pricing), so each
// language is its own indexable page. The app strips the prefix and runs the router under it (basename).

export const PREFIXED_LANGS: LangCode[] = ['de', 'fr', 'es', 'zh', 'it'];

/** '/de/pricing' → { lang: 'de', rest: '/pricing' }; '/pricing' → { lang: null, rest: '/pricing' }. */
export const splitLangPrefix = (pathname: string): { lang: LangCode | null; rest: string } => {
  const m = /^\/(de|fr|es|zh|it)(?=\/|$)/.exec(pathname || '/');
  return m ? { lang: m[1] as LangCode, rest: pathname.slice(m[0].length) || '/' } : { lang: null, rest: pathname || '/' };
};

/** The address of `path` (prefix-free, may carry ?query#hash) in `lang`. */
export const localizedPath = (path: string, lang: LangCode): string => {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (lang === 'en') return p;
  if (p === '/') return `/${lang}`;                       // home: /de, not /de/
  if (/^\/[?#]/.test(p)) return `/${lang}${p.slice(1)}`;  // home with a query: /de?x=1
  return `/${lang}${p}`;
};

/** A code, a browser tag ("de-CH") or a name stored by the old dropdown ("Spanish") → a supported code. */
export const normaliseLanguage = (value: unknown): LangCode => {
  if (typeof value !== 'string') return 'en';
  const v = value.trim().toLowerCase();
  if (!v) return 'en';
  if (NAME_TO_CODE[v]) return NAME_TO_CODE[v];
  const primary = v.split(/[-_]/)[0];
  return CODES.includes(primary) ? (primary as LangCode) : 'en';
};
