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
import { XpLevelPill } from '../components/gamification/XpLevelPill.jsx';
import { DailyQuestsCard } from '../components/gamification/DailyQuestsPopover.jsx';
import { ChestRewardModal } from '../components/gamification/ChestRewardModal.jsx';
import { ActivityHeatmap } from '../components/gamification/ActivityHeatmap.jsx';
import { AuthModal } from '../components/modals/AuthModal.jsx';

export function HubHomePage() {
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
  const claimLocalDailyChest = useLearningStore((s) => s.claimLocalDailyChest);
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
        await rpcClaimDailyChest();
      } catch {
        return;
      }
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
            <div className="brand-title">Dev Learning Hub</div>
            <div className="brand-sub">Multi-Course Interactive Platform</div>
          </div>
        </div>

        <div className="hub-nav-actions">
          <XpLevelPill stats={stats} />
          <Link to="/leaderboard" className="btn btn-outline btn-sm">
            <Trophy size={14} /> <span>Giải đấu</span>
          </Link>
          <Link to="/review" className="btn btn-outline btn-sm">
            <Brain size={14} /> <span>Ôn tập ({dueMistakes})</span>
          </Link>
          <Link to="/profile" className="btn btn-outline btn-sm">
            <User size={14} /> <span>Hồ sơ &amp; Shop</span>
          </Link>

          {user ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={signOut}>
              <LogOut size={14} /> <span>Đăng xuất</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAuthOpen(true)}>
              <LogIn size={14} /> <span>Đăng nhập</span>
            </button>
          )}

          <button type="button" className="icon-btn" aria-label="Đổi giao diện" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <main className="hub-main">
        <div className="hub-hero">
          <h1>Trung tâm Học tập Đa Khóa Học</h1>
          <p>
            {user
              ? `Đang đồng bộ Cloud (${user.email || 'Authenticated'})`
              : 'Đang dùng Local Guest Mode — Đăng nhập bất cứ lúc nào để đồng bộ đa thiết bị và thi đấu giải tuần.'}
          </p>
        </div>

        <div className="hub-top-grid">
          <div className="hub-kpis" style={{ marginBottom: 0 }}>
            <div className="hub-kpi-card">
              <div className="hub-kpi-label">Bài học đã hoàn thành</div>
              <div className="hub-kpi-value" style={{ color: 'var(--success)' }}>{totalCompletedLessons}</div>
            </div>
            <div className="hub-kpi-card">
              <div className="hub-kpi-label">Lỗi sai cần ôn hôm nay</div>
              <div className="hub-kpi-value" style={{ color: 'var(--warning)' }}>{dueMistakes}</div>
            </div>
          </div>

          <DailyQuestsCard dailyQuests={dailyQuests} onClaimChest={handleClaimChest} />
        </div>

        <div style={{ margin: '18px 0 22px' }}>
          <ActivityHeatmap activityLog={activityLog} />
        </div>

        <div className="filter-chips" role="group" aria-label="Lọc theo danh mục">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-btn${category === cat ? ' active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat === 'all' ? 'Tất cả khóa học' : cat}
            </button>
          ))}
        </div>

        {loading && <div className="empty-state-card">Đang tải danh sách khóa học...</div>}
        {error && <div className="empty-state-card">Lỗi tải dữ liệu: {error}</div>}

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

              return (
                <article key={item.id} className={`course-card${isPlanned ? ' planned' : ''}`}>
                  <div className="course-card-top">
                    <span className="track-pill">{item.category}</span>
                    <span className="badge-muted">
                      {isPlanned ? 'Coming Soon' : `${doneCount}/${total} bài (${pct}%)`}
                    </span>
                  </div>

                  <h2>{item.title}</h2>
                  <p className="course-card-desc">{item.description}</p>

                  {!isPlanned && total > 0 && (
                    <div className="progress-bar-track" style={{ width: '100%' }}>
                      <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}

                  <div className="course-card-foot">
                    <span className="badge-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <BookOpen size={13} /> {total} bài
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} /> {item.estimatedHours || 0}h
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Layers size={13} /> {item.runnerType}
                      </span>
                    </span>

                    {isPlanned ? (
                      <button type="button" className="btn btn-outline btn-sm" disabled>
                        Sắp ra mắt
                      </button>
                    ) : (
                      <Link to={targetUrl} className="btn btn-primary btn-sm">
                        <span>{doneCount > 0 ? 'Tiếp tục' : 'Bắt đầu'}</span>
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
