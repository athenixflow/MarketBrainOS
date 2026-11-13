// Guards email translations (functions/src/email/i18n.ts; design doc stage 2).
//
// What must hold:
// - Every string an email wraps in et('…') / emsg('…') is translated in de fr es zh it, keeping its
//   {placeholders} and the HTML tags inside it (a dropped </a> breaks the rest of the email).
// - English emails are unchanged: emailT('en') and emailT(undefined) return the source.
// - The honesty rules hold in email copy too.
//
// Runs in `npm run build`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { emailT } from '../functions/src/email/i18n';
import { placeholders } from './i18n/extract';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const ok = (cond: unknown, msg: string) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failures++;
};

const LIT = String.raw`('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\`(?:[^\`\\$]|\\.)*\`)`;
const CALL = new RegExp(String.raw`(?<![\w.$])(et|emsg)\(\s*` + LIT, 'g');
const unquote = (lit: string): string => {
  const q = lit[0];
  const body = lit.slice(1, -1);
  if (q === '`') return body.replace(/\\`/g, '`').replace(/\\\\/g, '\\');
  const dq = q === '"' ? body : body.replace(/\\'/g, "'").replace(/"/g, '\\"');
  try { return JSON.parse(`"${dq}"`); } catch { return body; }
};
const extract = (code: string) => [...code.matchAll(CALL)].map((m) => unquote(m[2]));

// --- engine ---
const en = emailT(undefined);
ok(en('Reset your password.') === 'Reset your password.', 'no language → English');
ok(emailT('en')('{n} tokens', { n: 3 }) === '3 tokens', 'English fills placeholders');
ok(emailT('Portuguese')('Hello') === 'Hello', 'a dropped language falls back to English');
ok(en('btn|Sign in') === 'Sign in', 'context prefix stripped in English');

// --- extractor control ---
const ctl = extract(`et('A'); et(\`B\`); emsg("C"); x.et('no'); et(\`no \${x}\`)`);
ok(ctl.join() === 'A,B,C', 'control: extractor finds et/emsg literals only');

// --- completeness ---
const dir = path.join(root, 'functions/src/email');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'i18n.ts');
const sources = new Set<string>();
for (const f of files) for (const s of extract(fs.readFileSync(path.join(dir, f), 'utf8'))) if (s.trim()) sources.add(s);
ok(sources.size > 0, `found ${sources.size} email strings`);

const tags = (s: string) => (s.match(/<\/?[a-z][a-z0-9]*/gi) || []).map((x) => x.toLowerCase()).sort().join();
const BANNED = /prognostizierte[rn]?\s+Gewinner|gagnant\s+(prévu|projeté)|ganador\s+(proyectado|previsto)|预测(的)?(获胜|赢家)|vincitore\s+(previsto|proiettato)/i;

for (const lang of ['de', 'fr', 'es', 'zh', 'it']) {
  const dict: Record<string, string> = (await import(pathToFileURL(path.join(dir, 'locales', `${lang}.ts`)).href)).default;
  const missing = [...sources].filter((k) => !dict[k] || !dict[k].trim());
  ok(missing.length === 0, `${lang}: every email string translated${missing.length ? ` — ${missing.length} missing, e.g. ${missing.slice(0, 3).map((m) => JSON.stringify(m.slice(0, 60))).join(', ')}` : ''}`);
  const badPh = [...sources].filter((k) => dict[k] && placeholders(k).join() !== placeholders(dict[k]).join());
  ok(badPh.length === 0, `${lang}: placeholders kept${badPh.length ? ` — ${badPh.slice(0, 3).map((m) => JSON.stringify(m.slice(0, 60))).join(', ')}` : ''}`);
  const badTags = [...sources].filter((k) => dict[k] && tags(k) !== tags(dict[k]));
  ok(badTags.length === 0, `${lang}: HTML tags kept${badTags.length ? ` — ${badTags.slice(0, 3).map((m) => JSON.stringify(m.slice(0, 60))).join(', ')}` : ''}`);
  ok(!Object.values(dict).some((v) => BANNED.test(v)), `${lang}: no prediction claims`);
}

if (failures) {
  console.error(`\nemail-i18n.test: ${failures} failure(s)`);
  process.exit(1);
}
console.log('\nemail-i18n.test: all checks passed');
