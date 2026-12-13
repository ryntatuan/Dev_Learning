import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Coins, LogIn, LogOut, ShoppingBag, Sparkles } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BADGE_CATALOG, getTitleDisplayName, SHOP_ITEMS, xpForLevel } from '../config/gamificationRules.js';
import { fetchRegistry } from '../services/courseService.js';
import { rpcPurchaseShopItem, updateProfileDisplay } from '../services/rpcService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useLearningStore } from '../store/useLearningStore.js';
import { ActivityHeatmap } from '../components/gamification/ActivityHeatmap.jsx';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.jsx';
import { AuthModal } from '../components/modals/AuthModal.jsx';
import { useT } from '../config/i18n.js';

export function ShopProfilePage() {
  const { uiLang, t } = useT();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const stats = useLearningStore((s) => s.stats);
  const inventory = useLearningStore((s) => s.inventory);
  const achievements = useLearningStore((s) => s.achievements);
  const activityLog = useLearningStore((s) => s.activityLog);
  const coursesMap = useLearningStore((s) => s.courses);
  const activeTitle = useLearningStore((s) => s.activeTitle);
  const setActiveTitle = useLearningStore((s) => s.setActiveTitle);
  const purchaseLocalItem = useLearningStore((s) => s.purchaseLocalItem);
  const applyServerPurchase = useLearningStore((s) => s.applyServerPurchase);

  const [registry, setRegistry] = useState([]);
  const [shopMsg, setShopMsg] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  const level = stats?.level || 1;
  const xp = stats?.xp || 0;
  const curBase = xpForLevel(level);
  const nextBase = xpForLevel(level + 1);
  const levelPct = nextBase > curBase ? Math.min(100, Math.round(((xp - curBase) / (nextBase - curBase)) * 100)) : 0;

  useEffect(() => {
    fetchRegistry().then(setRegistry).catch(() => {});
  }, []);

  const chartData = registry
    .filter((c) => c.status === 'published')
    .map((c) => {
      const done = coursesMap?.[c.id]?.completedLessons?.length || 0;
      const total = c.totalLessons || 1;
      return {
        name: c.shortTitle || c.id,
        percent: Math.round((done / total) * 100),
      };
    });

  const handleBuy = async (item) => {
    setShopMsg('');
    if (user) {
      try {
        const rpcRes = await rpcPurchaseShopItem(item.code);
        if (rpcRes) {
          applyServerPurchase(rpcRes);
          setShopMsg(t('shopPurchased', { name: item.name }));
        }
      } catch (err) {
        setShopMsg(err.message || t('shopPurchaseFailed'));
      }
      return;
    }
    const res = purchaseLocalItem(item.code);
    if (!res.ok) setShopMsg(res.error);
    else setShopMsg(t('shopPurchased', { name: item.name }));
  };

  const handleEquipTitle = async (code) => {
    setActiveTitle(code);
    if (user) {
      try {
        await updateProfileDisplay({ activeTitle: code });
      } catch {}
    }
  };

  return (
    <div className="hub-page">
      <header className="hub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={14} /> {t('backToHub')}
          </Link>
          <strong>{t('navProfile')}</strong>
          {user?.email && <span className="badge-muted">({user.email})</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <LanguageSwitcher />
          <span className="gamify-pill credits">
            <Coins size={14} /> {stats?.credits || 0} {t('shopCreditsUnit')}
          </span>
          {user ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={signOut}>
              <LogOut size={14} /> <span>{t('authSignOut')}</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAuthOpen(true)}>
              <LogIn size={14} /> <span>{t('signIn')}</span>
            </button>
          )}
        </div>
      </header>

      <main className="hub-main">
        <div className="hub-kpis">
          <div className="hub-kpi-card">
            <div className="hub-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} /> {t('profileStatsTitle')}
            </div>
            <div className="hub-kpi-value">Lv.{level} ({xp} XP)</div>
            <div style={{ marginTop: 10 }}>
              <div className="progress-bar-track" style={{ width: '100%', height: 6 }}>
                <div className="progress-bar-fill" style={{ width: `${levelPct}%` }} />
              </div>
              <div className="badge-muted" style={{ marginTop: 4, fontSize: '0.74rem' }}>
                {levelPct}% → Lv.{level + 1} ({nextBase} XP)
              </div>
            </div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">{t('shopEquipped')}</div>
            <div className="hub-kpi-value" style={{ fontSize: '1.15rem', marginTop: 8 }}>
              {getTitleDisplayName(activeTitle)}
            </div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">{t('shopStreakFreezes')}</div>
            <div className="hub-kpi-value">{stats?.streak_freezes || 0} / 2</div>
          </div>
        </div>

        <ActivityHeatmap activityLog={activityLog} />

        {chartData.length > 0 && (
          <section className="section-card" style={{ marginTop: 20 }}>
            <h3 style={{ marginTop: 0 }}>{t('profileChartsTitle')} (%)</h3>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="percent" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section className="section-card" style={{ marginTop: 20 }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={18} /> {t('shopTitle')}
          </h3>
          {shopMsg && <p className="badge-muted" style={{ color: 'var(--accent)' }}>{shopMsg}</p>}
          <div className="courses-grid">
            {SHOP_ITEMS.map((item) => {
              const owned = item.kind === 'title' && inventory.includes(item.code);
              const equipped = activeTitle === item.code || activeTitle === item.name;
              const desc = uiLang === 'vi' && item.descriptionVi ? item.descriptionVi : item.description;
              return (
                <div key={item.code} className="course-card">
                  <div className="course-card-top">
                    <strong>{item.name}</strong>
                    <span className="track-pill">{item.price} {t('shopCreditsUnit')}</span>
                  </div>
                  <p className="course-card-desc">{desc}</p>
                  <div className="course-card-foot">
                    {owned ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={equipped}
                        onClick={() => handleEquipTitle(item.code)}
                      >
                        {equipped ? t('shopEquipped') : t('shopEquip')}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleBuy(item)}>
                        {t('shopBuy', { price: item.price })}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="section-card" style={{ marginTop: 20 }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} /> {t('shopBadgesTitle')} ({achievements.length})
          </h3>
          {achievements.length === 0 ? (
            <p className="quiz-sub">{t('shopBadgesEmpty')}</p>
          ) : (
            <div className="courses-grid">
              {achievements.map((a) => {
                const info = BADGE_CATALOG[a.badge_code] || {
                  name: a.badge_code,
                  description: 'Earned inside Dev Learning Hub.',
                };
                return (
                  <div key={a.badge_code} className="course-card">
                    <strong>{info.name}</strong>
                    <p className="course-card-desc">
                      {uiLang === 'vi' && info.descriptionVi ? info.descriptionVi : info.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
