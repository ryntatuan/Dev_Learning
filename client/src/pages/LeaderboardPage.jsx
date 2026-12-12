import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Trophy } from 'lucide-react';
import { getTitleDisplayName, LEAGUE_TIERS } from '../config/gamificationRules.js';
import { addDaysIso, getTodayVnIso } from '../utils/backupBridge.js';
import { isCloudEnabled } from '../config/supabase.js';
import { fetchWeeklyLeaderboard } from '../services/rpcService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useLearningStore } from '../store/useLearningStore.js';
import { useT } from '../config/i18n.js';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.jsx';

const LOCAL_SAMPLE_PACERS = [
  { entry_id: 'p1', display_name: 'Ada [Pacer]', active_title: 'Pacer', weekly_xp: 260, is_bot: true },
  { entry_id: 'p2', display_name: 'Linus [Pacer]', active_title: 'Pacer', weekly_xp: 195, is_bot: true },
  { entry_id: 'p3', display_name: 'Grace [Pacer]', active_title: 'Pacer', weekly_xp: 140, is_bot: true },
  { entry_id: 'p4', display_name: 'Ken [Pacer]', active_title: 'Pacer', weekly_xp: 90, is_bot: true },
];

export function LeaderboardPage() {
  const { t } = useT();
  const user = useAuthStore((s) => s.user);
  const stats = useLearningStore((s) => s.stats);
  const activityLog = useLearningStore((s) => s.activityLog);
  const activeTitle = useLearningStore((s) => s.activeTitle);

  const [tier, setTier] = useState(stats?.league_tier || 'bronze');
  const [rows, setRows] = useState([]);
  const [weekKey, setWeekKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [boardError, setBoardError] = useState('');

  useEffect(() => {
    if (stats?.league_tier) {
      setTier(stats.league_tier);
    }
  }, [stats?.league_tier]);

  const computeLocalWeeklyXp = () => {
    const today = getTodayVnIso();
    let total = 0;
    for (let i = 0; i < 7; i++) {
      total += activityLog?.[addDaysIso(today, -i)]?.xp || 0;
    }
    return total;
  };

  const loadBoard = async (targetTier) => {
    if (!isCloudEnabled) {
      const localList = [
        ...LOCAL_SAMPLE_PACERS,
        {
          entry_id: 'local-you',
          display_name: `${t('leaderboardYou')} (${t('localSyncLabel')})`,
          active_title: activeTitle || 'apprentice',
          weekly_xp: computeLocalWeeklyXp(),
          is_bot: false,
        },
      ].sort((a, b) => b.weekly_xp - a.weekly_xp);
      setRows(localList);
      setWeekKey('Local Preview');
      return;
    }

    setLoading(true);
    setBoardError('');
    try {
      const res = await fetchWeeklyLeaderboard(targetTier);
      setWeekKey(res.weekKey || '');
      setRows(res.rows || []);
    } catch (err) {
      setBoardError(err?.message || 'Failed to load leaderboard.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard(tier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, stats?.xp]);

  return (
    <div className="hub-page">
      <header className="hub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={14} /> {t('backToHub')}
          </Link>
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Trophy size={16} /> {t('leaderboardTitle')} ({weekKey})
          </strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LanguageSwitcher />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => loadBoard(tier)}>
            <RefreshCw size={14} /> {t('refresh')}
          </button>
        </div>
      </header>

      <main className="hub-main" style={{ maxWidth: 860 }}>
        <div className="filter-chips">
          {LEAGUE_TIERS.map((lt) => (
            <button
              key={lt.id}
              type="button"
              className={`chip-btn${tier === lt.id ? ' active' : ''}`}
              onClick={() => setTier(lt.id)}
            >
              {lt.emoji} {lt.name}
            </button>
          ))}
        </div>

        <p className="quiz-sub" style={{ marginBottom: 16 }}>
          {t('leaderboardSub', { tier: tier.toUpperCase() })} {!user && t('leaderboardSignInNote')}
        </p>

        {loading ? (
          <div className="empty-state-card">{t('loadingLabel')}</div>
        ) : boardError ? (
          <div className="empty-state-card">{boardError}</div>
        ) : rows.length === 0 ? (
          <div className="empty-state-card">{t('leaderboardEmpty')}</div>
        ) : (
          <div className="step-card-wrap" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ padding: '12px 16px', textAlign: 'left' }}>#</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left' }}>{t('leaderboardLearner')}</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left' }}>{t('leaderboardTitleColumn')}</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>{t('leaderboardWeeklyXp')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const isYou = (user && r.user_id === user.id) || r.entry_id === 'local-you';
                  const zone = i < 10 ? 'promote' : i >= 25 ? 'demote' : '';
                  return (
                    <tr
                      key={r.entry_id}
                      style={{
                        background: isYou ? 'var(--accent-soft)' : undefined,
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <td style={{ padding: '11px 16px', fontWeight: 700 }}>
                        #{i + 1} {zone === 'promote' && <span className="pill-tiny up">▲</span>}
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <strong>{r.display_name}</strong>{' '}
                        {r.is_bot && <span className="track-pill">Pacer</span>}
                        {isYou && <span className="track-pill">{t('leaderboardYou')}</span>}
                      </td>
                      <td style={{ padding: '11px 16px', color: 'var(--text-secondary)' }}>
                        {getTitleDisplayName(r.active_title)}
                      </td>
                      <td style={{ padding: '11px 16px', textAlign: 'right', fontWeight: 700 }}>
                        {r.weekly_xp} XP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
