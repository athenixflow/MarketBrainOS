// Collects every English source string the interface translates: t('…'), tp('…', '…', n), msg('…'),
// and <T k="…" />. Shared by scripts/i18n.test.ts (completeness) and scripts/i18n/status.ts
// (what still needs translating).
import fs from 'node:fs';
import path from 'node:path';

// `assets` holds the generated media index, whose image alt texts are msg()-marked.
export const SCAN_DIRS = ['App.tsx', 'pages', 'components', 'config', 'services', 'context', 'i18n', 'assets'];
// Internal admin console stays English (design doc: admin is used only by the team).
const SKIP = [/[\\/]components[\\/]admin[\\/]/, /[\\/]i18n[\\/]locales[\\/]/, /\.test\.tsx?$/];

const walk = (abs: string, out: string[]) => {
  if (!fs.existsSync(abs)) return;
  const st = fs.statSync(abs);
  if (st.isFile()) { if (/\.(ts|tsx)$/.test(abs) && !SKIP.some((r) => r.test(abs))) out.push(abs); return; }
  for (const e of fs.readdirSync(abs)) walk(path.join(abs, e), out);
};

export const sourceFiles = (root: string): string[] => {
  const out: string[] = [];
  for (const d of SCAN_DIRS) walk(path.join(root, d), out);
  return out.sort();
};

// A JS string literal: '…', "…" or `…` without ${}.
const LIT = String.raw`('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\`(?:[^\`\\$]|\\.)*\`)`;
const CALL = new RegExp(String.raw`(?<![\w.$])(t|msg)\(\s*` + LIT, 'g');
const PLURAL = new RegExp(String.raw`(?<![\w.$])tp\(\s*` + LIT + String.raw`\s*,\s*` + LIT, 'g');
const JSX_T = /<T\s+k=(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|\{\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\s*\})/g;

const unquote = (lit: string): string => {
  const q = lit[0];
  const body = lit.slice(1, -1);
  if (q === '`') return body.replace(/\\`/g, '`').replace(/\\\\/g, '\\');
  // JSON can read a double-quoted literal; convert a single-quoted one first.
  const dq = q === '"' ? body : body.replace(/\\'/g, "'").replace(/"/g, '\\"');
  try { return JSON.parse(`"${dq}"`); } catch { return body; }
};

export const extractFrom = (code: string): string[] => {
  const found: string[] = [];
  for (const m of code.matchAll(CALL)) found.push(unquote(m[2]));
  for (const m of code.matchAll(PLURAL)) { found.push(unquote(m[1])); found.push(unquote(m[2])); }
  // <Seo title="…" description="…"> literals: Seo translates them itself (components/Seo.tsx).
  for (const tag of code.matchAll(/<Seo\b[\s\S]*?\/>/g)) {
    for (const m of tag[0].matchAll(/\b(?:title|description)="([^"]*)"/g)) found.push(m[1]);
  }
  for (const m of code.matchAll(JSX_T)) {
    if (m[1] != null) found.push(m[1].replace(/\\"/g, '"'));
    else if (m[2] != null) found.push(m[2].replace(/\\'/g, "'"));
    else if (m[3] != null) found.push(unquote(m[3]));
  }
  return found.filter((s) => s.trim().length > 0);
};

export const extractAll = (root: string): Map<string, string[]> => {
  const where = new Map<string, string[]>();
  for (const f of sourceFiles(root)) {
    const rel = path.relative(root, f).replace(/\\/g, '/');
    for (const s of extractFrom(fs.readFileSync(f, 'utf8'))) {
      if (!where.has(s)) where.set(s, []);
      if (!where.get(s)!.includes(rel)) where.get(s)!.push(rel);
    }
  }
  return where;
};

export const TARGET_LANGS = ['de', 'fr', 'es', 'zh', 'it'] as const;

export const loadDict = (root: string, lang: string): Record<string, string> => {
  const dir = path.join(root, 'i18n', 'locales', lang);
  const out: Record<string, string> = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    Object.assign(out, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  }
  return out;
};

export const placeholders = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
