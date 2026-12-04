export type Lang = 'en' | 'bn';

export const LANG_KEY = 'an-noor-lang';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

export function readLang(): Lang {
  try {
    if (typeof localStorage === 'undefined') return 'en';
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'en' || stored === 'bn') return stored;
    return 'bn';
  } catch {
    return 'en';
  }
}

export function writeLang(lang: Lang) {
  localStorage.setItem(LANG_KEY, lang);
}

export function localizeDigits(value: string, lang: Lang = readLang()): string {
  if (lang !== 'bn') return value;
  return value.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function formatLocaleNumber(value: number, lang: Lang = readLang()): string {
  const text = (Number(value) || 0).toLocaleString('en-BD');
  return localizeDigits(text, lang);
}
