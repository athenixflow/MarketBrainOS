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

/** A code, a browser tag ("de-CH") or a name stored by the old dropdown ("Spanish") → a supported code. */
export const normaliseLanguage = (value: unknown): LangCode => {
  if (typeof value !== 'string') return 'en';
  const v = value.trim().toLowerCase();
  if (!v) return 'en';
  if (NAME_TO_CODE[v]) return NAME_TO_CODE[v];
  const primary = v.split(/[-_]/)[0];
  return CODES.includes(primary) ? (primary as LangCode) : 'en';
};
