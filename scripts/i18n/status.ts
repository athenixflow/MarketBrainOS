// Shows what still needs translating, and writes the work list for translators.
//   npx tsx scripts/i18n/status.ts            → counts per language
//   npx tsx scripts/i18n/status.ts --write    → also writes i18n/todo/<lang>.json: { "English": "" } for each
//                                                missing string (the todo folder is not shipped)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractAll, loadDict, TARGET_LANGS } from './extract';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sources = extractAll(root);
const write = process.argv.includes('--write');
console.log(`${sources.size} source strings`);
for (const lang of TARGET_LANGS) {
  const dict = loadDict(root, lang);
  const missing = [...sources.keys()].filter((k) => !(k in dict));
  const stale = Object.keys(dict).filter((k) => !sources.has(k));
  console.log(`${lang}: ${missing.length} missing, ${stale.length} no longer used`);
  if (write) {
    const dir = path.join(root, 'i18n', 'todo');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${lang}.json`), JSON.stringify(Object.fromEntries(missing.map((k) => [k, ''])), null, 2) + '\n');
  }
}
