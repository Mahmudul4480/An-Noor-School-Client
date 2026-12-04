import { cn } from '../../lib/utils';
import { useT } from '../../i18n';

export function LanguageToggle() {
  const { lang, setLang, t } = useT();
  return (
    <div className="inline-flex rounded-xl border border-school-border overflow-hidden text-[10px] font-black" style={{ fontFamily: "'Anek Bangla', sans-serif" }} role="group" aria-label="Language">
      <button type="button" data-readonly-allow onClick={() => setLang('en')} className={cn('px-3 py-2', lang === 'en' ? 'bg-school-blue text-white' : 'bg-white text-school-muted')}>
        {t('lang.english')}
      </button>
      <button type="button" data-readonly-allow onClick={() => setLang('bn')} className={cn('px-3 py-2', lang === 'bn' ? 'bg-school-gold text-school-blue' : 'bg-white text-school-muted')}>
        {t('lang.bangla')}
      </button>
    </div>
  );
}
