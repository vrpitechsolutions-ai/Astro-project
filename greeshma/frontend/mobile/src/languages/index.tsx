import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { en, type TranslationKeys } from './en';
import { te } from './te';
import { hi } from './hi';

export type SupportedLanguage = 'en' | 'te' | 'hi';

const LANGUAGE_STORAGE_KEY = 'astroconnect_selected_language';

export const languages: Record<SupportedLanguage, TranslationKeys> = {
  en,
  te,
  hi,
};

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English – English',
  te: 'తెలుగు – Telugu',
  hi: 'हिन्दी – Hindi',
};

const LOCALE_MAP: Record<SupportedLanguage, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

export function formatCurrencyLocale(amount: number, lang: SupportedLanguage): string {
  try {
    return new Intl.NumberFormat(LOCALE_MAP[lang], {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `₹${amount.toFixed(2)}`;
  }
}

export function formatDateLocale(dateInput: string | number | Date, lang: SupportedLanguage): string {
  try {
    return new Intl.DateTimeFormat(LOCALE_MAP[lang], {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(dateInput));
  } catch {
    return String(dateInput);
  }
}

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationKeys;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => undefined,
  t: en,
});

export function LanguageProvider({
  initialLanguage = 'en',
  children,
}: {
  initialLanguage?: SupportedLanguage;
  children: ReactNode;
}) {
  const [language, setLanguageState] = useState<SupportedLanguage>(initialLanguage);

  useEffect(() => {
    let cancelled = false;
    SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY)
      .then((saved) => {
        if (!cancelled && (saved === 'en' || saved === 'te' || saved === 'hi')) {
          setLanguageState(saved);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, lang).catch(() => undefined);
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: languages[language] ?? en,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
