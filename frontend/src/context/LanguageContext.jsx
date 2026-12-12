/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { translations } from '../i18n/translations';

const LanguageContext = createContext(null);

function loadStoredLanguage() {
  try {
    const saved = localStorage.getItem('app_language');
    return saved === 'ta' ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(loadStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLanguage = useCallback((nextLang) => {
    const normalized = nextLang === 'ta' ? 'ta' : 'en';
    setLang(normalized);
    localStorage.setItem('app_language', normalized);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => {
      const next = prev === 'en' ? 'ta' : 'en';
      localStorage.setItem('app_language', next);
      return next;
    });
  }, []);

  const t = useCallback(
    (path) => {
      const keys = path.split('.');
      let node = translations[lang] || translations.en;
      for (const k of keys) {
        if (node && typeof node === 'object' && k in node) {
          node = node[k];
        } else {
          // Fallback to English if key is missing
          let fallback = translations.en;
          for (const fk of keys) {
            fallback = fallback?.[fk];
          }
          return fallback ?? path;
        }
      }
      return node;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

