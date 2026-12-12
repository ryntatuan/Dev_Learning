import { Languages } from 'lucide-react';
import { useLearningStore } from '../../store/useLearningStore.js';
import { tr } from '../../config/i18n.js';

export function LanguageSwitcher({ allowBilingual = false }) {
  const uiLang = useLearningStore((s) => s.uiLang || 'en');
  const preferredLang = useLearningStore((s) => s.preferredLang || 'en');
  const setUiLang = useLearningStore((s) => s.setUiLang);
  const setPreferredLang = useLearningStore((s) => s.setPreferredLang);

  const activeMode = allowBilingual && preferredLang === 'bilingual' ? 'bilingual' : uiLang;

  const selectMode = (mode) => {
    if (mode === 'bilingual') {
      setPreferredLang('bilingual');
      return;
    }
    setUiLang(mode);
  };

  return (
    <div
      className="lang-switcher"
      role="group"
      aria-label={tr(uiLang, 'switchLangAria')}
      title={tr(uiLang, 'switchLangAria')}
    >
      <Languages size={14} className="lang-switcher-icon" />
      <button
        type="button"
        className={`lang-btn${activeMode === 'en' ? ' active' : ''}`}
        onClick={() => selectMode('en')}
      >
        EN
      </button>
      <button
        type="button"
        className={`lang-btn${activeMode === 'vi' ? ' active' : ''}`}
        onClick={() => selectMode('vi')}
      >
        VI
      </button>
      {allowBilingual && (
        <button
          type="button"
          className={`lang-btn${activeMode === 'bilingual' ? ' active' : ''}`}
          onClick={() => selectMode('bilingual')}
        >
          EN+VI
        </button>
      )}
    </div>
  );
}
