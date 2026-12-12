import { useT } from '../../config/i18n.js';

export function AttributionFooter({ attribution }) {
  const { t } = useT();
  if (!attribution) return null;
  return (
    <footer className="attribution-footer">
      <span>
        {t('attributionPrefix')} <strong>{attribution.sourceName || attribution.author}</strong> —{' '}
        <strong>{attribution.author}</strong> ({t('attributionLicense')} {attribution.license})
      </span>
      {attribution.sourceUrl && (
        <a href={attribution.sourceUrl} target="_blank" rel="noopener noreferrer">
          Source Repo →
        </a>
      )}
    </footer>
  );
}
