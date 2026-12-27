import type { PlayerCardData } from '../types/game';
import { TIER_COLORS } from '../data/catalog';

interface PlayerCardProps {
  player: PlayerCardData;
  selected?: boolean;
  onClick?: () => void;
  footer?: React.ReactNode;
  compact?: boolean;
}

export function PlayerCard({ player, selected, onClick, footer, compact }: PlayerCardProps) {
  const palette = TIER_COLORS[player.tier] || TIER_COLORS.GOLD;

  return (
    <div
      className={`fc-card ${selected ? 'selected' : ''}`}
      style={{
        background: palette.bg,
        borderColor: selected ? '#fde047' : `${palette.accent}aa`,
        color: palette.text,
        cursor: onClick ? 'pointer' : 'default',
      }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="fc-card-top">
        <div className="fc-ovr-block">
          <span className="fc-ovr" style={{ color: '#fff' }}>
            {player.ovr}
          </span>
          <span className="fc-pos" style={{ color: palette.accent }}>
            {player.position}
          </span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="fc-flag">{player.countryFlag}</div>
          <div style={{ fontSize: '0.62rem', fontWeight: 800, opacity: 0.85 }}>LV.{player.level}</div>
        </div>
      </div>

      <div className="fc-portrait-wrap">
        {player.portrait ? (
          <img src={player.portrait} alt={player.name} />
        ) : (
          <div className="fc-avatar-fallback" style={{ background: palette.accent }}>
            {player.shortName.slice(0, 2)}
          </div>
        )}
      </div>

      <div className="fc-name">{player.shortName}</div>
      <div className="fc-tier" style={{ color: palette.accent }}>
        {palette.label}
      </div>

      {!compact && (
        <div className="fc-mini-stats">
          <div>
            <b>{player.stats.speed}</b>
            SPD
          </div>
          <div>
            <b>{player.stats.shooting}</b>
            SHO
          </div>
          <div>
            <b>{player.stats.dribbling}</b>
            DRI
          </div>
        </div>
      )}

      {footer && <div style={{ marginTop: 8 }}>{footer}</div>}
    </div>
  );
}
