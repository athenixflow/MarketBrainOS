import React, { useEffect, useSyncExternalStore } from 'react';
import { getLang, interpolate, setActiveLanguage, subscribe, t, tp, Vars } from './core';
import { LangCode, normaliseLanguage } from '../config/languages';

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
  try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* private mode: the profile still holds it */ }
};

/**
 * Keeps the interface language in step with the signed-in user's Settings. Signed out, the stored
 * choice (or English) applies. The stored copy also lets the next page load start in the right language.
 */
export const LanguageSync: React.FC<{ profileLanguage?: string | null; signedIn: boolean }> = ({ profileLanguage, signedIn }) => {
  useEffect(() => {
    const lang = signedIn && profileLanguage ? normaliseLanguage(profileLanguage) : (readStoredLanguage() ?? 'en');
    storeLanguage(lang);
    void setActiveLanguage(lang);
  }, [profileLanguage, signedIn]);
  return null;
};
