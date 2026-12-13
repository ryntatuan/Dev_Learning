import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CapstoneTracker } from '../components/practice/CapstoneTracker.jsx';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.jsx';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { useLearningStore } from '../store/useLearningStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { fetchCourse } from '../services/courseService.js';
import { queueCourseProgressSync } from '../services/syncService.js';
import { useT } from '../config/i18n.js';

const EMPTY_MILESTONES = {};

export function CourseCapstonePage() {
  const { t } = useT();
  const { courseId } = useParams();
  const user = useAuthStore((s) => s.user);
  const bucket = useLearningStore((s) => s.courses?.[courseId]);
  const toggleMilestone = useLearningStore((s) => s.toggleCapstoneMilestone);

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetchCourse(courseId)
      .then((c) => {
        if (!cancelled) setCourse(c);
      })
      .catch(() => {
        if (!cancelled) {
          setCourse(null);
          setError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, reloadKey]);

  const handleToggle = (id, checked) => {
    toggleMilestone(courseId, id, checked);
    if (user) {
      const updated = useLearningStore.getState().courses?.[courseId];
      if (updated) queueCourseProgressSync(user.id, courseId, updated);
    }
  };

  return (
    <div className="hub-page">
      <header className="hub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <BrandLogo compact />
          <span className="brand-divider" aria-hidden="true">/</span>
          <Link to={`/courses/${courseId}`} className="btn btn-outline btn-sm">
            <ArrowLeft size={14} /> {t('backToCourse')}
          </Link>
          <strong>{t('capstoneTitle')}</strong>
        </div>
        <LanguageSwitcher />
      </header>
      <main className="hub-main">
        {loading ? (
          <div className="empty-state-card">{t('loadingLesson')}</div>
        ) : error ? (
          <div className="empty-state-card">
            <h3>{t('loadErrorTitle')}</h3>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              {t('retry')}
            </button>
          </div>
        ) : !course?.hasCapstone ? (
          <div className="empty-state-card">
            <h3>{t('capstoneUnavailableTitle')}</h3>
            <p>{t('capstoneUnavailableSub')}</p>
            <Link to={`/courses/${courseId}`} className="btn btn-primary" style={{ marginTop: 12 }}>
              <ArrowLeft size={14} /> {t('backToCourse')}
            </Link>
          </div>
        ) : (
          <CapstoneTracker
            courseId={courseId}
            milestones={bucket?.capstoneMilestones || EMPTY_MILESTONES}
            onToggleMilestone={handleToggle}
          />
        )}
      </main>
    </div>
  );
}
