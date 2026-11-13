// Registers how dictionaries load in the browser. Each language is split into parts
// (locales/de/001.json …) so it can be translated in pieces; only the active language is fetched.
import { Dict, setDictionaryLoader } from './core';

const parts = import.meta.glob<{ default: Dict }>('./locales/*/*.json');

setDictionaryLoader(async (lang) => {
  if (lang === 'en') return {};
  const mine = Object.keys(parts).filter((p) => p.startsWith(`./locales/${lang}/`)).sort();
  const loaded = await Promise.all(mine.map((p) => parts[p]()));
  return Object.assign({}, ...loaded.map((m) => m.default));
});
