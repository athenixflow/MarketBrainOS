// Guards the interface translations (docs/superpowers/specs/2026-11-13-multilingual-design.md, stage 2+).
//
// What must hold:
// - Every string the interface wraps for translation exists in every language (de fr es zh it).
//   A missing one shows in English to that user; the build refuses it instead.
// - A translation keeps every {placeholder} of its English source, or a number/name silently vanishes.
// - The honesty rules hold in every language: no translated "projected winner"/"predicted conversions".
// - The engine itself: English passes through, context prefixes are stripped, placeholders fill.
//
// Runs in `npm run build`.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractAll, extractFrom, loadDict, placeholders, TARGET_LANGS } from './i18n/extract';
import { t, tp, __setForTest } from '../i18n/core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
let failures = 0;
const ok = (cond: unknown, msg: string) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failures++;
};

// --- the engine ---
__setForTest('en', {});
ok(t('Token balance') === 'Token balance', 'English passes through');
ok(t('plan|Free') === 'Free', 'a context prefix is stripped in English');
ok(t('{n} tokens left', { n: 5 }) === '5 tokens left', 'placeholders fill');
ok(tp('{n} token', '{n} tokens', 1) === '1 token' && tp('{n} token', '{n} tokens', 3) === '3 tokens', 'plural picks by count');
__setForTest('de', { 'Token balance': 'Token-Guthaben', 'plan|Free': 'Kostenlos', '{n} tokens left': 'Noch {n} Tokens' });
ok(t('Token balance') === 'Token-Guthaben', 'a translation is used');
ok(t('plan|Free') === 'Kostenlos', 'a context key translates');
ok(t('{n} tokens left', { n: 7 }) === 'Noch 7 Tokens', 'placeholders fill inside a translation');
ok(t('Not in the dictionary') === 'Not in the dictionary', 'a missing key falls back to English');
__setForTest('en', {});

// --- the extractor (with controls) ---
const sample = `t('Plain'); t("Dbl \\"q\\""); t(\`Tick\`); t(\`no \${x}\`); msg('Marked'); tp('{n} item', '{n} items', n);
<T k="Read the {terms}." terms={x} /> foo.t('NotMine'); format('x'); it('test name')`;
const got = extractFrom(sample);
for (const want of ['Plain', 'Dbl "q"', 'Tick', 'Marked', '{n} item', '{n} items', 'Read the {terms}.']) ok(got.includes(want), `extractor finds ${JSON.stringify(want)}`);
ok(!got.includes('NotMine') && !got.some((s) => s.includes('${')) && !got.includes('test name'), 'extractor ignores methods, template interpolation and other calls');

// --- completeness ---
const sources = extractAll(root);
ok(sources.size > 0, `found ${sources.size} strings to translate`);
const BANNED: Record<string, RegExp> = {
  de: /prognostizierte[rn]?\s+(Gewinner|Leistung|Ergebnisse?|Conversions?)|vorhergesagte[rn]?\s+(Gewinner|Ergebnisse?|Conversions?)/i,
  fr: /gagnant\s+(prévu|projeté|prédit)|(résultats?|conversions?|performances?)\s+(prévue?s?|projetée?s?|prédite?s?)/i,
  es: /ganador\s+(proyectado|previsto|pronosticado)|(resultados?|conversiones?|rendimiento)\s+(proyectad[oa]s?|previst[oa]s?|pronosticad[oa]s?)/i,
  zh: /预测(的)?(获胜|赢家|胜出|转化|业绩|结果)|预计(的)?(获胜|赢家|胜出)/,
  it: /vincitore\s+(previsto|proiettato|stimato)|(risultati|conversioni|prestazioni)\s+(previst[ie]|proiettat[ie])/i,
};
for (const lang of TARGET_LANGS) {
  const dict = loadDict(root, lang);
  const missing = [...sources.keys()].filter((k) => !(k in dict) || !String(dict[k]).trim());
  ok(missing.length === 0, `${lang}: every string translated${missing.length ? ` — ${missing.length} missing, e.g. ${missing.slice(0, 5).map((m) => JSON.stringify(m)).join(', ')} (run: npx tsx scripts/i18n/status.ts)` : ''}`);
  const badPh = [...sources.keys()].filter((k) => k in dict && placeholders(k).join() !== placeholders(dict[k]).join());
  ok(badPh.length === 0, `${lang}: placeholders kept${badPh.length ? ` — wrong in ${badPh.slice(0, 5).map((m) => JSON.stringify(m)).join(', ')}` : ''}`);
  // Docs paragraphs carry inline markup (**bold**, `code`, [label](/path)): a translation must keep the
  // same link targets and the same number of bold/code markers, or a link breaks or bold runs on.
  const markup = (s: string) => [
    [...s.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]).sort().join('|'),
    (s.match(/\*\*/g) || []).length,
    (s.match(/`/g) || []).length,
  ].join('#');
  const badMarkup = [...sources.keys()].filter((k) => k in dict && /\*\*|`|\]\(/.test(k) && markup(k) !== markup(dict[k]));
  ok(badMarkup.length === 0, `${lang}: inline markup and link targets kept${badMarkup.length ? ` — ${badMarkup.slice(0, 3).map((m) => JSON.stringify(m.slice(0, 60))).join(', ')}` : ''}`);
  const claims = Object.entries(dict).filter(([, v]) => BANNED[lang].test(v));
  ok(claims.length === 0, `${lang}: no prediction claims${claims.length ? ` — ${claims.slice(0, 3).map(([k]) => JSON.stringify(k)).join(', ')}` : ''}`);
}
// Negative controls for the honesty patterns.
ok(BANNED.de.test('Prognostizierter Gewinner') && BANNED.fr.test('Gagnant prévu') && BANNED.es.test('Ganador proyectado')
  && BANNED.zh.test('预测获胜者') && BANNED.it.test('Vincitore previsto'), 'control: each language catches its prediction claim');

if (failures) {
  console.error(`\ni18n.test: ${failures} failure(s)`);
  process.exit(1);
}
console.log('\ni18n.test: all checks passed');
