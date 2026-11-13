import React, { useEffect, useState } from 'react';
import { LangCode, LANGUAGES, normaliseLanguage } from '../config/languages';
import { goToLanguage, readStoredLanguage, storeLanguage, URL_LANG } from '../i18n/react';

/*
 * "Diese Seite auf Deutsch ansehen?" — offered once to a signed-out visitor on an English page whose
 * BROWSER prefers one of our languages (not their IP: location is a poor guess at language, and a
 * silent switch would hide the English pages from search engines). Never shown again once they choose
 * either way, never in the prerender snapshot. Its text is in the language it offers, because the
 * visitor it is for may not read English — so it carries its own six strings instead of the dictionary.
 */
const COPY: Record<Exclude<LangCode, 'en'>, { q: string; yes: string; keep: string }> = {
  de: { q: 'Diese Seite auf Deutsch ansehen?', yes: 'Auf Deutsch', keep: 'Englisch beibehalten' },
  fr: { q: 'Voir ce site en français ?', yes: 'En français', keep: "Rester en anglais" },
  es: { q: '¿Ver este sitio en español?', yes: 'En español', keep: 'Seguir en inglés' },
  zh: { q: '以中文浏览本网站？', yes: '切换到中文', keep: '继续使用英文' },
  it: { q: 'Vuoi vedere questo sito in italiano?', yes: 'In italiano', keep: "Resta in inglese" },
};

/** The first language the browser asks for, if it is one we offer other than English. */
export const preferredBrowserLanguage = (langs: readonly string[] | undefined): Exclude<LangCode, 'en'> | null => {
  for (const tag of langs || []) {
    const code = normaliseLanguage(tag);
    // The visitor's FIRST supported preference decides: someone who lists English before German reads English.
    if (code === 'en' && /^en\b/i.test(tag)) return null;
    if (code !== 'en') return code;
  }
  return null;
};

const LanguageSuggestion: React.FC = () => {
  const [offer, setOffer] = useState<Exclude<LangCode, 'en'> | null>(null);

  useEffect(() => {
    if ((window as any).__MBOS_PRERENDER || URL_LANG || readStoredLanguage()) return;
    setOffer(preferredBrowserLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]));
  }, []);

  if (!offer) return null;
  const c = COPY[offer];
  const native = LANGUAGES.find((l) => l.code === offer)?.label;
  return (
    <div role="region" aria-label={c.q} lang={offer === 'zh' ? 'zh-Hans' : offer}
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[60] bg-[#121212] border border-gray-800 rounded-2xl shadow-2xl shadow-black/40 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
      <p className="text-sm text-gray-200 flex-1">{c.q}</p>
      <div className="flex gap-2 shrink-0">
        <button type="button" onClick={() => goToLanguage(offer)}
          className="px-4 py-2 rounded-xl bg-[#FF0000] text-white text-xs font-bold hover:bg-red-600 transition-colors" title={native}>
          {c.yes}
        </button>
        <button type="button" onClick={() => { storeLanguage('en'); setOffer(null); }}
          className="px-4 py-2 rounded-xl border border-gray-700 text-gray-300 text-xs font-bold hover:text-white hover:border-gray-500 transition-colors">
          {c.keep}
        </button>
      </div>
    </div>
  );
};

export default LanguageSuggestion;
