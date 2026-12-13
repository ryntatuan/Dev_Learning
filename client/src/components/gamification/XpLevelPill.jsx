import { Flame, Sparkles, Coins } from 'lucide-react';
import { xpForLevel } from '../../config/gamificationRules.js';

export function XpLevelPill({ stats, hideLevel = false }) {
  const level = stats?.level || 1;
  const xp = stats?.xp || 0;
  const credits = stats?.credits || 0;
  const streak = stats?.current_streak || 0;
  const curBase = xpForLevel(level);
  const nextBase = xpForLevel(level + 1);
  const pct = nextBase > curBase ? Math.min(100, Math.round(((xp - curBase) / (nextBase - curBase)) * 100)) : 0;

  return (
    <div className="gamify-strip" title={hideLevel ? `${credits} Credits · ${streak}d streak` : `Level ${level}: ${xp} XP (${pct}% to Level ${level + 1})`}>
      {!hideLevel && (
        <span className="gamify-pill level">
          <Sparkles size={13} /> Lv.{level} ({xp} XP)
        </span>
      )}
      <span className="gamify-pill credits">
        <Coins size={13} /> {credits}
      </span>
      <span className="gamify-pill streak">
        <Flame size={13} /> {streak}d
      </span>
    </div>
  );
}
