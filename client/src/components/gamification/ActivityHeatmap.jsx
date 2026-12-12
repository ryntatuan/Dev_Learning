import { addDaysIso, getTodayVnIso } from '../../utils/backupBridge.js';
import { useT } from '../../config/i18n.js';

export function ActivityHeatmap({ activityLog = {} }) {
  const { t } = useT();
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
        <strong>{t('heatmapTitle')}</strong>
        <span className="badge-muted">XP Ledger</span>
      </div>
      <div className="heatmap-grid" role="img" aria-label={t('heatmapTitle')}>
        {days.map((d) => (
          <div
            key={d.iso}
            className={`heat-cell lvl-${levelForXp(d.xp)}`}
            title={t('heatmapTooltip', { date: d.iso, xp: d.xp, actions: d.actions })}
          />
        ))}
      </div>
    </div>
  );
}
