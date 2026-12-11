import { Languages } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../i18n/types';

export function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.switcher.ariaLabel}
      className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-[60] inline-flex items-center gap-1 p-1 bg-[#FAF9F7]/95 backdrop-blur-md border border-[#D6D3CB] rounded-full shadow-md"
    >
      <span
        aria-hidden="true"
        className="pl-2 pr-1 text-[#2D4739] flex items-center justify-center"
      >
        <Languages className="w-3.5 h-3.5" />
      </span>

      {SUPPORTED_LANGUAGES.map((item) => {
        const isActive = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLang(item.code)}
            aria-pressed={isActive}
            title={item.label}
            className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isActive
                ? 'bg-[#2D4739] text-white shadow-xs'
                : 'text-[#575652] hover:text-[#141413] hover:bg-[#EFECE6]'
            }`}
          >
            {item.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
