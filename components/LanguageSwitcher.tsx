import React from 'react';
import { LangCode, LANGUAGES } from '../config/languages';
import { goToLanguage, useT } from '../i18n/react';
import { useAuth } from '../context/AuthContext';
import { updateUserProfile } from '../services/persistenceService';

/**
 * The always-available language picker (public nav/footer). Each language is listed under its own name.
 * Switching loads the same page at that language's address; a signed-in user's Settings language is
 * updated too, so their analyses and emails follow.
 */
const LanguageSwitcher: React.FC<{ tone?: 'dark' | 'light'; className?: string }> = ({ tone = 'dark', className = '' }) => {
  const { t, lang } = useT();
  const { user } = useAuth();

  const change = async (next: LangCode) => {
    if (next === lang) return;
    if (user) { try { await updateUserProfile(user.uid, { language: next }); } catch { /* the address still switches */ } }
    goToLanguage(next);
  };

  return (
    <label className={`inline-flex items-center gap-2 ${className}`}>
      <span className="sr-only">{t('Language')}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={`w-4 h-4 ${tone === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
        <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
      </svg>
      <select
        value={lang}
        onChange={(e) => void change(e.target.value as LangCode)}
        className={`bg-transparent text-xs font-bold cursor-pointer focus:outline-none ${tone === 'dark' ? 'text-gray-300 hover:text-white' : 'text-gray-700'}`}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="text-black">{l.label}</option>
        ))}
      </select>
    </label>
  );
};

export default LanguageSwitcher;
