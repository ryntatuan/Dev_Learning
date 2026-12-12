import { addDaysIso, getTodayVnIso } from '../../utils/backupBridge.js';

export function ActivityHeatmap({ activityLog = {} }) {
  const today = getTodayVnIso();
  const days = [];
  for (let i = 139; i >= 0; i--) {
    const iso = addDaysIso(today, -i);
    const entry = activityLog?.[iso] || { xp: 0, actions: 0 };
    days.push({ iso, xp: entry.xp || 0, actions: entry.actions || 0 });
  }

  const levelForXp = (xp) => {
    if (xp <= 0) return 0;
    if (xp < 25) return 1;
    if (xp < 60) return 2;
    if (xp < 120) return 3;
    return 4;
  };

  return (
    <div className="heatmap-wrap">
      <div className="heatmap-head">
        <strong>Nhật ký học tập (20 tuần gần nhất)</strong>
        <span className="badge-muted">Nguồn: Sổ cái XP</span>
      </div>
      <div className="heatmap-grid" role="img" aria-label="Biểu đồ hoạt động học tập 20 tuần">
        {days.map((d) => (
          <div
            key={d.iso}
            className={`heat-cell lvl-${levelForXp(d.xp)}`}
            title={`${d.iso}: ${d.xp} XP (${d.actions} hoạt động)`}
          />
        ))}
      </div>
    </div>
  );
}
