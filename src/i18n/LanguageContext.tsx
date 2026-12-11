import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { EN_TRANSLATIONS } from './en';
import { ID_TRANSLATIONS } from './id';
import type { Language, TranslationDict } from './types';
import { ZH_TRANSLATIONS } from './zh';

const STORAGE_KEY = 'wedding_invitation_lang';

const DICTIONARIES: Record<Language, TranslationDict> = {
  id: ID_TRANSLATIONS,
  en: EN_TRANSLATIONS,
  zh: ZH_TRANSLATIONS,
};

function isSupportedLanguage(value: string | null | undefined): value is Language {
  return value === 'id' || value === 'en' || value === 'zh';
}

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'id';

  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang')?.toLowerCase();
  if (isSupportedLanguage(queryLang)) {
    return queryLang;
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)?.toLowerCase();
    if (isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }

  return 'id';
}

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => getInitialLanguage());

  const t = DICTIONARIES[lang];

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : lang;
    document.title = t.meta.pageTitle;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, t.meta.pageTitle]);

  const setLang = (next: Language) => {
    setLangState(next);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
