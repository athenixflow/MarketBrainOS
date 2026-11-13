import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { getLang, interpolate, setActiveLanguage, subscribe, t, tp, Vars } from './core';
import { LangCode, localizedPath, normaliseLanguage, splitLangPrefix } from '../config/languages';

export const LANG_STORAGE_KEY = 'mb_lang';

/** Re-renders the caller when the language changes. Returns the same `t`/`tp` non-React code uses. */
export const useT = () => {
  const lang = useSyncExternalStore(subscribe, getLang, () => 'en' as LangCode);
  return { t, tp, lang };
};

/**
 * A translated sentence with React elements inside it:
 *   <T k="Read the {terms} first." terms={<Link to="/terms">{t('terms')}</Link>} />
 * The translation keeps {terms} wherever its grammar puts it.
 */
export const T: React.FC<{ k: string } & Record<string, React.ReactNode>> = ({ k, ...slots }) => {
  useT();
  const textVars: Vars = {};
  for (const [name, v] of Object.entries(slots)) if (typeof v === 'string' || typeof v === 'number') textVars[name] = v;
  const text = t(k, textVars);
  const pieces = text.split(/(\{\w+\})/g);
  return (
    <>
      {pieces.map((p, i) => {
        const m = /^\{(\w+)\}$/.exec(p);
        if (m && m[1] in slots) return <React.Fragment key={i}>{slots[m[1]]}</React.Fragment>;
        return <React.Fragment key={i}>{interpolate(p)}</React.Fragment>;
      })}
    </>
  );
};

export const readStoredLanguage = (): LangCode | null => {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    return v ? normaliseLanguage(v) : null;
  } catch { return null; }
};

export const storeLanguage = (lang: LangCode) => {
  try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* private mode: the URL still carries it */ }
};

/** The language in this page's address, fixed for the life of the page (switching reloads). */
export const URL_LANG: LangCode | null =
  typeof window === 'undefined' ? null : splitLangPrefix(window.location.pathname).lang;

const isPrerender = () => typeof window !== 'undefined' && !!(window as any).__MBOS_PRERENDER;

/** Loads the same page in another language. A full load: the router runs under the language prefix. */
export const goToLanguage = (lang: LangCode) => {
  if (typeof window === 'undefined') return;
  const { rest } = splitLangPrefix(window.location.pathname);
  const target = localizedPath(rest + window.location.search + window.location.hash, lang);
  storeLanguage(lang);
  if (target !== window.location.pathname + window.location.search + window.location.hash) window.location.assign(target);
};

/**
 * THE ADDRESS DECIDES THE LANGUAGE. /de/pricing is German for everybody, including search engines, which
 * is why a language is never switched silently on one URL. What this component adds:
 * - On a plain (English) address, a visitor's saved choice — their Settings language when signed in,
 *   else what they picked before in this browser — moves them to their language's address.
 * - When a signed-in user changes the language in Settings, the page follows it.
 * - A signed-in user with no saved language who browses in one gets it saved, so their analyses and
 *   emails use it too.
 */
export const LanguageSync: React.FC<{
  profileLanguage?: string | null;
  signedIn: boolean;
  saveProfileLanguage?: (lang: LangCode) => void;
}> = ({ profileLanguage, signedIn, saveProfileLanguage }) => {
  const prevProfile = useRef<LangCode | null | undefined>(undefined);
  const current: LangCode = URL_LANG ?? 'en';

  useEffect(() => {
    void setActiveLanguage(current);
    if (URL_LANG) storeLanguage(URL_LANG);
  }, [current]);

  useEffect(() => {
    if (isPrerender()) return;
    const profileLang = signedIn && profileLanguage ? normaliseLanguage(profileLanguage) : null;
    const prev = prevProfile.current;
    prevProfile.current = profileLang;

    // Settings changed the language during this visit: follow it. (From one language to another only:
    // the profile LOADING, unknown → its language, is not a change and must not override a /fr link.)
    if (prev && profileLang && prev !== profileLang && profileLang !== current) {
      goToLanguage(profileLang);
      return;
    }
    // Signed in, nothing saved yet, browsing in a language: save it.
    if (signedIn && !profileLanguage && current !== 'en' && saveProfileLanguage) saveProfileLanguage(current);
    // A plain address and a saved non-English choice: go to it — unless the visitor asked for English on
    // purpose (?hl=en, e.g. the legal pages' "Read the English version" link).
    const askedForEnglish = new URLSearchParams(window.location.search).get('hl') === 'en';
    if (!URL_LANG && !askedForEnglish) {
      const want = profileLang ?? readStoredLanguage();
      if (want && want !== 'en') goToLanguage(want);
    }
  }, [profileLanguage, signedIn, current, saveProfileLanguage]);

  return null;
};
