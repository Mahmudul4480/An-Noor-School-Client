import React from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { isDemoLoginEnabled } from '../lib/auth';
import { bn } from './bn';
import { en, type DictKey } from './en';
import { formatLocaleNumber, localizeDigits, readLang, writeLang, type Lang } from './lang';

const tables: Record<Lang, Record<DictKey, string>> = { en, bn };

export function translate(lang: Lang, key: DictKey, vars?: Record<string, string | number>): string {
  let text = tables[lang][key] ?? tables.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
  n: (value: number) => string;
  digits: (value: string) => string;
}

const I18nContext = React.createContext<I18nValue | null>(null);

async function pullProfileLanguage(apply: (lang: Lang) => void) {
  if (isDemoLoginEnabled || !auth.currentUser) return;
  try {
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    const language = snap.data()?.language;
    if (language === 'en' || language === 'bn') apply(language);
  } catch {
    /* localStorage still holds the choice */
  }
}

async function pushProfileLanguage(lang: Lang) {
  if (isDemoLoginEnabled || !auth.currentUser) return;
  try {
    await updateDoc(doc(db, 'users', auth.currentUser.uid), { language: lang });
  } catch {
    /* A profile doc is optional. The toggle still persists in this browser. */
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>(() => readLang());

  const apply = React.useCallback((next: Lang, persistProfile = false) => {
    writeLang(next);
    setLangState(next);
    document.documentElement.lang = next === 'bn' ? 'bn' : 'en';
    if (persistProfile) void pushProfileLanguage(next);
  }, []);

  React.useEffect(() => {
    apply(readLang());
    if (isDemoLoginEnabled) return;
    const stop = onAuthStateChanged(auth, () => {
      void pullProfileLanguage((next) => apply(next));
    });
    return () => stop();
  }, [apply]);

  const value = React.useMemo<I18nValue>(() => ({
    lang,
    setLang: (next) => apply(next, true),
    t: (key, vars) => translate(lang, key, vars),
    n: (amount) => formatLocaleNumber(amount, lang),
    digits: (text) => localizeDigits(text, lang),
  }), [lang, apply]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nValue {
  const value = React.useContext(I18nContext);
  if (!value) throw new Error('useT must be used inside I18nProvider');
  return value;
}
