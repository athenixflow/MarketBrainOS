// Guards multilingual output (docs/superpowers/specs/2026-11-13-multilingual-design.md, stage 1).
//
// What must hold:
// - The Settings dropdown and the server agree on the language list (en de fr es zh it), and both read a
//   legacy stored name ("Spanish", "German") or a browser tag ("de-CH") as the same code.
// - English adds NOTHING to the prompt, so English output is byte-for-byte what it was before.
// - Any other language tells the model to write in it while keeping the values the UI matches on in
//   English: AngleMiner type/channel, TestLab label/winnerLabel, Conversion Doctor severity/priority.
// - Every model call inside executeAnalysis and the executive briefing carries the user's language.
//   A call that forgets it silently answers in English, which is the bug this feature exists to fix.
//
// Runs in `npm run build`. Makes no network call.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGE_CODES, normaliseLanguage, languageDirective, systemFor } from '../functions/src/language';
import { LANGUAGES, normaliseLanguage as clientNormalise } from '../config/languages';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
let failures = 0;
const ok = (cond: unknown, msg: string) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failures++;
};

// --- one list, two sides ---
ok(JSON.stringify([...LANGUAGE_CODES]) === JSON.stringify(['en', 'de', 'fr', 'es', 'zh', 'it']), 'server offers exactly en de fr es zh it');
ok(JSON.stringify(LANGUAGES.map((l) => l.code)) === JSON.stringify([...LANGUAGE_CODES]), 'Settings dropdown offers the same codes in the same order');
ok(LANGUAGES.every((l) => l.label && l.label.length > 1), 'every language has a display label');

// --- normalising what is stored or sent ---
const cases: Array<[unknown, string]> = [
  ['de', 'de'], ['DE', 'de'], ['de-CH', 'de'], ['German', 'de'], ['Deutsch', 'de'],
  ['Spanish', 'es'], ['es-MX', 'es'], ['French', 'fr'], ['Chinese', 'zh'], ['zh-Hans-CN', 'zh'], ['Italian', 'it'],
  ['English', 'en'], ['', 'en'], [undefined, 'en'], [null, 'en'], [42, 'en'],
  // Dropped from the list: fall back to English rather than to a language the UI cannot show.
  ['Portuguese', 'en'], ['Arabic', 'en'], ['Hindi', 'en'], ['pt-BR', 'en'],
];
for (const [input, want] of cases) {
  ok(normaliseLanguage(input) === want, `server reads ${JSON.stringify(input)} as ${want}`);
  ok(clientNormalise(input) === want, `client reads ${JSON.stringify(input)} as ${want}`);
}

// --- the prompt ---
ok(languageDirective('en') === '', 'English adds nothing to the prompt');
ok(systemFor('BASE', 'en') === 'BASE', 'English system instruction is unchanged');
for (const code of ['de', 'fr', 'es', 'zh', 'it'] as const) {
  const d = languageDirective(code);
  const name = { de: 'German', fr: 'French', es: 'Spanish', zh: 'Simplified Chinese', it: 'Italian' }[code];
  ok(d.includes(name), `${code}: names ${name}`);
  ok(systemFor('BASE', code).startsWith('BASE') && systemFor('BASE', code).includes(name), `${code}: appended to the base instruction`);
}
const de = languageDirective('de');
for (const fixed of ["'type'", "'channel'", "'label'", "'winnerLabel'", "'severity'", "'priority'", 'JSON keys']) {
  ok(de.includes(fixed), `directive keeps ${fixed} in English`);
}
ok(/verbatim/i.test(de), 'directive keeps quoted user text verbatim');

// --- every call in the analysis paths carries the language ---
const src = fs.readFileSync(path.join(root, 'functions/src/index.ts'), 'utf8');
const body = (start: string) => {
  const i = src.indexOf(start);
  if (i < 0) return '';
  const next = src.indexOf('\nexport const ', i + start.length);
  return src.slice(i, next < 0 ? undefined : next);
};
const callsWithoutLang = (code: string) => {
  const calls = code.match(/(askJson|generateText)\([^;]*?;/gs) || [];
  return calls.filter((c) => !/\blang\b|systemFor\(/.test(c));
};
const exec = body('export const executeAnalysis');
const brief = body('export const generateExecutiveBriefing');
ok(exec.length > 0 && brief.length > 0, 'found executeAnalysis and generateExecutiveBriefing');
ok((exec.match(/askJson\(|generateText\(/g) || []).length >= 6, 'executeAnalysis still makes its model calls');
const missing = [...callsWithoutLang(exec), ...callsWithoutLang(brief)];
ok(missing.length === 0, `every model call passes the language${missing.length ? `: missing in ${missing.map((m) => m.slice(0, 60)).join(' | ')}` : ''}`);
// Negative control: the scan must catch a call that omits it.
ok(callsWithoutLang(`x = await askJson('pro', prompt);`).length === 1, 'control: a call without the language is caught');
ok(/normaliseLanguage\(/.test(exec), 'executeAnalysis reads the user language through normaliseLanguage');

if (failures) {
  console.error(`\nlanguage.test: ${failures} failure(s)`);
  process.exit(1);
}
console.log('\nlanguage.test: all checks passed');
