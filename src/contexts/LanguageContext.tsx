import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations, type TranslationKey } from '@/locales/translations';
import { formatCurrency, formatDate, formatNumber } from '@/lib/calculations/finance';

export type Lang = 'bn' | 'en';

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
  money: (amount: number, showDecimals?: boolean) => string;
  num: (value: number) => string;
  date: (dateStr: string | null | undefined) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('sh_lang');
    return saved === 'en' ? 'en' : 'bn';
  });

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('sh_lang', l);
    document.documentElement.lang = l;
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback((key: TranslationKey) => translations[lang][key] ?? key, [lang]);
  const money = useCallback(
    (amount: number, showDecimals = true) => formatCurrency(amount, lang, showDecimals),
    [lang]
  );
  const num = useCallback((value: number) => formatNumber(value, lang), [lang]);
  const date = useCallback((d: string | null | undefined) => formatDate(d, lang), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, money, num, date }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
