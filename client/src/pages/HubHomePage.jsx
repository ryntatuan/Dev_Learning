import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Clock,
  Layers,
  LogIn,
  LogOut,
  Moon,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import { fetchRegistry } from '../services/courseService.js';
import { rpcClaimDailyChest } from '../services/rpcService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useLearningStore } from '../store/useLearningStore.js';
import { getTodayVnIso } from '../utils/backupBridge.js';
import { useT } from '../config/i18n.js';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.jsx';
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
  const signOut = useAuthStore((s) => s.signOut);

  const coursesMap = useLearningStore((s) => s.courses);
  const stats = useLearningStore((s) => s.stats);
  const dailyQuests = useLearningStore((s) => s.dailyQuests);
  const mistakes = useLearningStore((s) => s.mistakes);
  const activityLog = useLearningStore((s) => s.activityLog);
  const syncStatus = useLearningStore((s) => s.syncStatus);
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
        <div className="brand-link">
          <span className="brand-badge">DH</span>
          <div>
            <div className="brand-title">{t('brandName')}</div>
            <div className="brand-sub">{t('brandTagline')}</div>
          </div>
        </div>

        <div className="hub-nav-actions">
          <XpLevelPill stats={stats} />
          <Link to="/leaderboard" className="btn btn-outline btn-sm">
            <Trophy size={14} /> <span>{t('navLeaderboard')}</span>
          </Link>
          <Link to="/review" className="btn btn-outline btn-sm">
            <Brain size={14} /> <span>{t('navMistakes')} ({dueMistakes})</span>
          </Link>
          <Link to="/profile" className="btn btn-outline btn-sm">
            <User size={14} /> <span>{t('navProfile')}</span>
          </Link>

          <LanguageSwitcher />

          {user && (
            <span className="track-pill" title="Cloud Sync Status">
              {syncStatus === 'syncing'
                ? t('syncingLabel')
                : syncStatus === 'offline'
                  ? t('syncOffline')
                  : syncStatus === 'synced'
                    ? t('cloudSyncLabel')
                    : t('syncingLabel')}
            </span>
          )}

          {user ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={signOut}>
              <LogOut size={14} /> <span>{t('authSignOut')}</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAuthOpen(true)}>
              <LogIn size={14} /> <span>{t('signIn')}</span>
            </button>
          )}

          <button type="button" className="icon-btn" aria-label={t('toggleThemeAria')} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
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

              return (
                <article key={item.id} className={`course-card${isPlanned ? ' planned' : ''}`}>
                  <div className="course-card-top">
                    <span className="track-pill">{item.category}</span>
                    <span className="badge-muted">
                      {isPlanned ? t('comingSoon') : `${doneCount}/${total} (${pct}%)`}
                    </span>
                  </div>

                  <h2>{item.title}</h2>
                  <p className="course-card-desc">
                    {uiLang === 'vi' && item.descriptionVi ? item.descriptionVi : item.description}
                  </p>

                  {!isPlanned && total > 0 && (
                    <div className="progress-bar-track" style={{ width: '100%' }}>
                      <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}

                  <div className="course-card-foot">
                    <span className="badge-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <BookOpen size={13} /> {total} {t('lessonsUnit')}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} /> {item.estimatedHours || 0}{t('hoursUnit')}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Layers size={13} /> {runnerLabel}
                      </span>
                    </span>

                    {isPlanned ? (
                      <button type="button" className="btn btn-outline btn-sm" disabled>
                        {t('comingSoon')}
                      </button>
                    ) : (
                      <Link to={targetUrl} className="btn btn-primary btn-sm">
                        <span>{doneCount > 0 ? t('continueLearning') : t('startCourse')}</span>
                        <ArrowRight size={14} />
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
