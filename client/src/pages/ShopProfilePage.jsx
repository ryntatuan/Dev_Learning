import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Coins, ShoppingBag } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BADGE_CATALOG, SHOP_ITEMS } from '../config/gamificationRules.js';
import { fetchRegistry } from '../services/courseService.js';
import { rpcPurchaseShopItem, updateProfileDisplay } from '../services/rpcService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useLearningStore } from '../store/useLearningStore.js';
import { ActivityHeatmap } from '../components/gamification/ActivityHeatmap.jsx';

export function ShopProfilePage() {
  const user = useAuthStore((s) => s.user);
  const stats = useLearningStore((s) => s.stats);
  const inventory = useLearningStore((s) => s.inventory);
  const achievements = useLearningStore((s) => s.achievements);
  const activityLog = useLearningStore((s) => s.activityLog);
  const coursesMap = useLearningStore((s) => s.courses);
  const activeTitle = useLearningStore((s) => s.activeTitle);
  const setActiveTitle = useLearningStore((s) => s.setActiveTitle);
  const purchaseLocalItem = useLearningStore((s) => s.purchaseLocalItem);

  const [registry, setRegistry] = useState([]);
  const [shopMsg, setShopMsg] = useState('');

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
        await rpcPurchaseShopItem(item.code);
      } catch (err) {
        setShopMsg(err.message || 'Không thể mua vật phẩm.');
        return;
      }
    }
    const res = purchaseLocalItem(item.code);
    if (!res.ok) setShopMsg(res.error);
    else setShopMsg(`Đã mua thành công: ${item.name}!`);
  };

  const handleEquipTitle = async (code, name) => {
    setActiveTitle(name);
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
            <ArrowLeft size={14} /> Hub
          </Link>
          <strong>Hồ sơ, Huy hiệu &amp; Cửa hàng Credits</strong>
        </div>
        <span className="gamify-pill credits">
          <Coins size={14} /> {stats?.credits || 0} Credits
        </span>
      </header>

      <main className="hub-main">
        <div className="hub-kpis">
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">Cấp độ</div>
            <div className="hub-kpi-value">Lv.{stats?.level || 1} ({stats?.xp || 0} XP)</div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">Danh hiệu đang đeo</div>
            <div className="hub-kpi-value" style={{ fontSize: '1.15rem', marginTop: 8 }}>{activeTitle}</div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">Streak Freezes</div>
            <div className="hub-kpi-value">{stats?.streak_freezes || 0} / 2</div>
          </div>
        </div>

        <ActivityHeatmap activityLog={activityLog} />

        {chartData.length > 0 && (
          <section className="section-card" style={{ marginTop: 20 }}>
            <h3 style={{ marginTop: 0 }}>Tiến độ theo từng khóa học (%)</h3>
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
            <ShoppingBag size={18} /> Cửa hàng Credits
          </h3>
          {shopMsg && <p className="badge-muted" style={{ color: 'var(--accent)' }}>{shopMsg}</p>}
          <div className="courses-grid">
            {SHOP_ITEMS.map((item) => {
              const owned = item.kind === 'title' && inventory.includes(item.code);
              const equipped = activeTitle === item.name;
              return (
                <div key={item.code} className="course-card">
                  <div className="course-card-top">
                    <strong>{item.name}</strong>
                    <span className="track-pill">{item.price} Credits</span>
                  </div>
                  <p className="course-card-desc">{item.description}</p>
                  <div className="course-card-foot">
                    {owned ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={equipped}
                        onClick={() => handleEquipTitle(item.code, item.name)}
                      >
                        {equipped ? 'Đang sử dụng' : 'Trang bị'}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleBuy(item)}>
                        Mua ({item.price}c)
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
            <Award size={18} /> Huy hiệu &amp; Cúp ({achievements.length})
          </h3>
          {achievements.length === 0 ? (
            <p className="quiz-sub">Hoàn thành bài học đầu tiên hoặc chuỗi 7 ngày để mở khóa huy hiệu.</p>
          ) : (
            <div className="courses-grid">
              {achievements.map((a) => {
                const info = BADGE_CATALOG[a.badge_code] || {
                  name: a.badge_code,
                  description: 'Thành tích đạt được trong Hub.',
                };
                return (
                  <div key={a.badge_code} className="course-card">
                    <strong>{info.name}</strong>
                    <p className="course-card-desc">{info.description}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
