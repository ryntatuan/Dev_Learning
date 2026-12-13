import { Link } from 'react-router-dom';
import { useT } from '../../config/i18n.js';

export function BrandLogo({ showTagline = false, compact = false, onClick }) {
  const { t } = useT();

  return (
    <Link to="/" className={`brand-link${compact ? ' compact' : ''}`} onClick={onClick} aria-label={t('brandName')}>
      <span className="brand-logo-wrap" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none" className="brand-logo-svg">
          <defs>
            <linearGradient id="ll-brand-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="55%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ll-brand-bg)" />
          <path
            d="M25 14h14M27 14v11.2L16.4 43.4A4.5 4.5 0 0 0 20.3 50h23.4a4.5 4.5 0 0 0 3.9-6.6L37 25.2V14"
            stroke="#ffffff"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21.2 38.5h21.6l3.2 5.4a2.2 2.2 0 0 1-1.9 3.3H19.9a2.2 2.2 0 0 1-1.9-3.3l3.2-5.4Z"
            fill="#e0f2fe"
            fillOpacity="0.95"
          />
          <circle cx="30" cy="32" r="2" fill="#ffffff" fillOpacity="0.9" />
          <circle cx="35.5" cy="27.5" r="1.4" fill="#ffffff" fillOpacity="0.75" />
        </svg>
      </span>
      <span className="brand-text-wrap">
        <span className="brand-title">{t('brandName')}</span>
        {showTagline && <span className="brand-sub">{t('brandTagline')}</span>}
      </span>
    </Link>
  );
}
