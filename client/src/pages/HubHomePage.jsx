import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Briefcase,
  Clock,
  Code2,
  Cpu,
  Globe,
  Layers,
  LogIn,
  Moon,
  Network,
  Sun,
  Terminal,
  User,
} from 'lucide-react';
import { fetchRegistry } from '../services/courseService.js';
import { rpcClaimDailyChest } from '../services/rpcService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useLearningStore } from '../store/useLearningStore.js';
import { getTodayVnIso } from '../utils/backupBridge.js';
import { useT } from '../config/i18n.js';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.jsx';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { XpLevelPill } from '../components/gamification/XpLevelPill.jsx';
import { DailyQuestsCard } from '../components/gamification/DailyQuestsPopover.jsx';
import { ChestRewardModal } from '../components/gamification/ChestRewardModal.jsx';
import { ActivityHeatmap } from '../components/gamification/ActivityHeatmap.jsx';
import { AuthModal } from '../components/modals/AuthModal.jsx';

export function HubHomePage() {
  const { uiLang, t } = useT();
  const [registry, setRegistry] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('all');
  const [authOpen, setAuthOpen] = useState(false);
  const [chestOpen, setChestOpen] = useState(false);

  const user = useAuthStore((s) => s.user);

  const coursesMap = useLearningStore((s) => s.courses);
  const stats = useLearningStore((s) => s.stats);
  const dailyQuests = useLearningStore((s) => s.dailyQuests);
  const mistakes = useLearningStore((s) => s.mistakes);
  const activityLog = useLearningStore((s) => s.activityLog);
  const claimLocalDailyChest = useLearningStore((s) => s.claimLocalDailyChest);
  const markDailyChestClaimedFromServer = useLearningStore((s) => s.markDailyChestClaimedFromServer);
  const theme = useLearningStore((s) => s.theme);
  const toggleTheme = useLearningStore((s) => s.toggleTheme);

  useEffect(() => {
    fetchRegistry()
      .then((list) => setRegistry(list))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = ['all', ...new Set(registry.map((c) => c.category).filter(Boolean))];
  const filtered = registry.filter((c) => category === 'all' || c.category === category);

  const totalCompletedLessons = Object.values(coursesMap || {}).reduce(
    (sum, bucket) => sum + (bucket?.completedLessons?.length || 0),
    0
  );

  const today = getTodayVnIso();
  const dueMistakes = (mistakes || []).filter(
    (m) => !m.mastered && (!m.next_review_date || m.next_review_date <= today)
  ).length;

  const handleClaimChest = async () => {
    if (user) {
      try {
        const rpcRes = await rpcClaimDailyChest();
        markDailyChestClaimedFromServer(rpcRes);
        setChestOpen(true);
      } catch (err) {
        if ((err?.message || '').toLowerCase().includes('already claimed')) {
          markDailyChestClaimedFromServer(null);
        }
      }
      return;
    }
    if (claimLocalDailyChest()) {
      setChestOpen(true);
    }
  };

  return (
    <div className="hub-page">
      <header className="hub-header">
        <BrandLogo showTagline />

        <div className="hub-nav-actions">
          <XpLevelPill stats={stats} hideLevel />
          <Link to="/review" className="btn btn-outline btn-sm">
            <Brain size={14} /> <span>{t('navMistakes')} ({dueMistakes})</span>
          </Link>

          <LanguageSwitcher />

          <button type="button" className="icon-btn" aria-label={t('toggleThemeAria')} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {user ? (
            <Link
              to="/profile"
              className="avatar-btn signed-in"
              aria-label={t('navProfile')}
              title={user?.email ? `${t('navProfile')} (${user.email})` : t('navProfile')}
            >
              {user?.user_metadata?.avatar_url ? (
                <img src={user.user_metadata.avatar_url} alt={t('navProfile')} className="avatar-img" />
              ) : user?.email ? (
                <span className="avatar-initials">{user.email.slice(0, 2).toUpperCase()}</span>
              ) : (
                <User size={16} />
              )}
            </Link>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAuthOpen(true)}>
              <LogIn size={14} /> <span>{t('signIn')}</span>
            </button>
          )}
        </div>
      </header>

      <main className="hub-main">
        <div className="hub-hero">
          <div className="track-pill" style={{ marginBottom: 10, display: 'inline-block' }}>
            {t('hubEyebrow')}
          </div>
          <h1>{t('hubHeroTitle')}</h1>
          <p>{t('hubHeroSub')}</p>
        </div>

        <div className="hub-top-grid">
          <div className="hub-kpis" style={{ marginBottom: 0 }}>
            <div className="hub-kpi-card">
              <div className="hub-kpi-label">{t('hubStatsLessons')}</div>
              <div className="hub-kpi-value" style={{ color: 'var(--success)' }}>{totalCompletedLessons}</div>
            </div>
            <div className="hub-kpi-card">
              <div className="hub-kpi-label">{t('mistakesFilterDue', { count: dueMistakes }).split(' (')[0]}</div>
              <div className="hub-kpi-value" style={{ color: 'var(--warning)' }}>{dueMistakes}</div>
            </div>
          </div>

          <DailyQuestsCard dailyQuests={dailyQuests} onClaimChest={handleClaimChest} />
        </div>

        <div style={{ margin: '18px 0 22px' }}>
          <ActivityHeatmap activityLog={activityLog} />
        </div>

        <div className="filter-chips" role="group" aria-label={t('navCatalog')}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-btn${category === cat ? ' active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat === 'all' ? t('allCategories') : cat}
            </button>
          ))}
        </div>

        {loading && <div className="empty-state-card">{t('loadingCatalog')}</div>}
        {error && <div className="empty-state-card">Error: {error}</div>}

        {!loading && !error && (
          <div className="courses-grid">
            {filtered.map((item) => {
              const bucket = coursesMap?.[item.id];
              const doneCount = bucket?.completedLessons?.length || 0;
              const total = item.totalLessons || 0;
              const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
              const isPlanned = item.status !== 'published';
              const targetUrl = bucket?.currentLessonId
                ? `/courses/${item.id}/lessons/${bucket.currentLessonId}`
                : `/courses/${item.id}`;
              const runnerLabel =
                item.runnerType === 'js-worker'
                  ? t('runnerJs')
                  : item.runnerType === 'pyodide'
                    ? t('runnerPy')
                    : item.runnerType === 'go-external'
                      ? t('runnerGo')
                      : t('runnerNone');
              const accent = item.accentColor || '#3b82f6';
              const CourseIcon =
                item.id === 'js-30-days'
                  ? Code2
                  : item.id === 'python-basics'
                    ? Terminal
                    : item.id === 'system-design'
                      ? Network
                      : item.id === 'nextjs-react'
                        ? Globe
                        : item.id === 'bapm-knowledge'
                          ? Briefcase
                          : Cpu;

              return (
                <article
                  key={item.id}
                  className={`course-card${isPlanned ? ' planned' : ''}${doneCount > 0 ? ' in-progress' : ''}`}
                  style={{ '--course-accent': accent }}
                >
                  <div className="course-card-top">
                    <div className="course-card-ident">
                      <span className="course-icon-badge" aria-hidden="true">
                        <CourseIcon size={18} />
                      </span>
                      <span className="course-cat-pill">{item.category}</span>
                    </div>
                    <span className={`course-progress-pill${doneCount > 0 ? ' active' : ''}`}>
                      {isPlanned ? t('comingSoon') : `${doneCount}/${total} · ${pct}%`}
                    </span>
                  </div>

                  <div className="course-card-body">
                    <h2 className="course-card-title">{item.title}</h2>
                    <p className="course-card-desc">
                      {uiLang === 'vi' && item.descriptionVi ? item.descriptionVi : item.description}
                    </p>
                  </div>

                  <div className="course-card-meta" aria-label="Course metadata">
                    <span className="course-meta-chip">
                      <BookOpen size={13} aria-hidden="true" />
                      <span>{total} {t('lessonsUnit')}</span>
                    </span>
                    <span className="course-meta-chip">
                      <Clock size={13} aria-hidden="true" />
                      <span>{item.estimatedHours || 0}{t('hoursUnit')}</span>
                    </span>
                    <span className="course-meta-chip">
                      <Layers size={13} aria-hidden="true" />
                      <span>{runnerLabel}</span>
                    </span>
                  </div>

                  {!isPlanned && total > 0 && (
                    <div className="course-progress-wrap" aria-label={`${pct}% completed`}>
                      <div className="progress-bar-track" style={{ width: '100%', height: 6 }}>
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${pct}%`, background: accent }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="course-card-foot">
                    {isPlanned ? (
                      <button type="button" className="btn btn-outline course-cta-btn" disabled>
                        {t('comingSoon')}
                      </button>
                    ) : (
                      <Link
                        to={targetUrl}
                        className={`btn course-cta-btn ${doneCount > 0 ? 'btn-primary' : 'btn-course-start'}`}
                      >
                        <span>{doneCount > 0 ? t('continueLearning') : t('startCourse')}</span>
                        <ArrowRight size={15} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ChestRewardModal open={chestOpen} onClose={() => setChestOpen(false)} />
    </div>
  );
}
