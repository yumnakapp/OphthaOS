import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getSetting, setSetting } from './Core_Database';
import { t as translate, getTextDirection } from './Core_Translations';

const LanguageContext = createContext({
  lang: 'ar',
  setLang: () => {},
  t: (key) => key,
  dir: 'rtl',
  loaded: false,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('ar');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await getSetting('language', 'ar');
      if (!cancelled) { setLangState(stored); setLoaded(true); }
    })();
    return () => { cancelled = true; };
  }, []);

  const setLang = useCallback((next) => {
    setLangState(next);
    setSetting('language', next); // fire-and-forget persistence
  }, []);

  const value = {
    lang,
    setLang,
    t: (key) => translate(key, lang),
    dir: getTextDirection(lang),
    loaded,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

/** @returns {{ lang: 'en'|'ar'|'mixed', setLang: (l:string)=>void, t: (key:string)=>string, dir: 'ltr'|'rtl', loaded: boolean }} */
export function useLanguage() {
  return useContext(LanguageContext);
}
