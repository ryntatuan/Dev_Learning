import { Link } from 'react-router-dom';
import { useT } from '../config/i18n.js';

export function NotFoundPage() {
  const { t } = useT();
  return (
    <div style={{ maxWidth: 560, margin: '80px auto', padding: '0 20px' }}>
      <div className="empty-state-card">
        <h1>404 — {t('notFoundTitle')}</h1>
        <p>{t('notFoundSub')}</p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>
          ← {t('backToHub')}
        </Link>
      </div>
    </div>
  );
}
