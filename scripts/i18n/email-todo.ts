// Writes i18n/todo/email-<lang>.json: { "English": "" } for every email string a language lacks.
//   npx tsx scripts/i18n/email-todo.ts
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIT = String.raw`('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\`(?:[^\`\\$]|\\.)*\`)`;
const CALL = new RegExp(String.raw`(?<![\w.$])(et|emsg)\(\s*` + LIT, 'g');
const unquote = (lit: string): string => {
  const q = lit[0];
  const body = lit.slice(1, -1);
  if (q === '`') return body.replace(/\\`/g, '`').replace(/\\\\/g, '\\');
  const dq = q === '"' ? body : body.replace(/\\'/g, "'").replace(/"/g, '\\"');
  try { return JSON.parse(`"${dq}"`); } catch { return body; }
};

const dir = path.join(root, 'functions/src/email');
const sources = new Set<string>();
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.ts') && n !== 'i18n.ts')) {
  for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(CALL)) { const s = unquote(m[2]); if (s.trim()) sources.add(s); }
}
fs.mkdirSync(path.join(root, 'i18n/todo'), { recursive: true });
for (const lang of ['de', 'fr', 'es', 'zh', 'it']) {
  const dict: Record<string, string> = (await import(pathToFileURL(path.join(dir, 'locales', `${lang}.ts`)).href)).default;
  const missing = [...sources].filter((k) => !dict[k]);
  fs.writeFileSync(path.join(root, 'i18n/todo', `email-${lang}.json`), JSON.stringify(Object.fromEntries(missing.map((k) => [k, ''])), null, 2) + '\n');
  console.log(`${lang}: ${missing.length} email strings to translate`);
}
