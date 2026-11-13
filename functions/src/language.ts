// The languages an analysis can be written in, and the instruction that asks the model for one.
// The Settings dropdown has its own copy of the list (config/languages.ts): the client cannot import
// from functions/, so scripts/language.test.ts fails the build if the two lists drift.
//
// Pure module: no imports, safe for build-time tests.

export const LANGUAGE_CODES = ['en', 'de', 'fr', 'es', 'zh', 'it'] as const;
export type LangCode = typeof LANGUAGE_CODES[number];

/** The name the model is asked to write in. */
const MODEL_NAMES: Record<LangCode, string> = {
  en: 'English', de: 'German', fr: 'French', es: 'Spanish', zh: 'Simplified Chinese', it: 'Italian',
};

/** Stored names from the old dropdown, and the languages' own names, mapped to a code. */
const NAME_TO_CODE: Record<string, LangCode> = {
  english: 'en', german: 'de', deutsch: 'de', french: 'fr', 'français': 'fr', francais: 'fr',
  spanish: 'es', 'español': 'es', espanol: 'es', chinese: 'zh', '中文': 'zh', italian: 'it', italiano: 'it',
};

/**
 * Reads whatever is stored or sent (a code, a browser tag like "de-CH", or a stored name like "Spanish")
 * as one of the supported codes. Anything else is English, including languages that left the list.
 */
export const normaliseLanguage = (value: unknown): LangCode => {
  if (typeof value !== 'string') return 'en';
  const v = value.trim().toLowerCase();
  if (!v) return 'en';
  if (NAME_TO_CODE[v]) return NAME_TO_CODE[v];
  const primary = v.split(/[-_]/)[0];
  return (LANGUAGE_CODES as readonly string[]).includes(primary) ? (primary as LangCode) : 'en';
};

/**
 * Appended to the system instruction. Empty for English so English output is exactly what it was.
 * The fixed values listed here are the ones the app sorts, filters or colours by; translating them
 * would empty AngleMiner's tabs and lose TestLab's winner.
 */
export const languageDirective = (code: LangCode): string => {
  if (code === 'en') return '';
  const name = MODEL_NAMES[code];
  return [
    '',
    `OUTPUT LANGUAGE: Write every piece of human-readable text in ${name}: summaries, findings, explanations, titles, hooks, rewrites and recommendations.`,
    `Keep these in English exactly as specified, because the app matches on them: all JSON keys; AngleMiner 'type' (Emotional, Fear, Aspiration, Curiosity, Authority, Differentiation, Story, Contrarian) and hook 'channel' (Ads, Organic, Funnel); TestLab 'label' and 'winnerLabel' (e.g. "Variant A"); Conversion Doctor 'severity' (Critical, High, Medium, Low) and 'priority' (High, Medium, Low).`,
    `Text the user supplied that you are asked to quote (a variant's 'text', a rewrite's 'original') stays verbatim in its original language. Product and brand names are not translated.`,
  ].join('\n');
};

export const systemFor = (base: string, code: LangCode): string => base + languageDirective(code);
