import { Volume2, VolumeX, Coins, Trophy, Download } from 'lucide-react';
import type { UserProfile } from '../types/game';

interface TopBarProps {
  profile: UserProfile;
  showInstallButton?: boolean;
  onInstallApp?: () => void;
  onOpenProfile: () => void;
  onOpenStore: () => void;
  onToggleSound: () => void;
}

export function TopBar({
  profile,
  showInstallButton,
  onInstallApp,
  onOpenProfile,
  onOpenStore,
  onToggleSound,
}: TopBarProps) {
  return (
    <header className="topbar">
      <button id="btn-topbar-profile" className="topbar-profile" onClick={onOpenProfile} type="button">
        <img src={profile.avatar || './images/thariq.jpg'} alt={profile.displayName} className="topbar-avatar" />
        <div className="topbar-meta">
          <span className="topbar-name">{profile.displayName}</span>
          <span className="topbar-sub">
            {profile.clubName} · Lv.{profile.level} · {profile.playerCode}
          </span>
        </div>
      </button>

      <div className="topbar-right">
        {showInstallButton && onInstallApp && (
          <button
            id="btn-topbar-install"
            className="icon-btn"
            onClick={onInstallApp}
            type="button"
            title="Install App ke Telefon"
            style={{ background: 'rgba(34,197,94,0.18)', borderColor: 'rgba(34,197,94,0.45)', color: '#86efac' }}
          >
            <Download size={16} />
          </button>
        )}

        <button id="btn-topbar-rank" className="icon-btn" onClick={onOpenProfile} title="Ranking" type="button" style={{ width: 'auto', padding: '0 10px', gap: 4, display: 'flex', fontSize: '0.78rem', fontWeight: 800, color: '#86efac' }}>
          <Trophy size={14} />
          {profile.rankPoints}
        </button>

        <button id="btn-topbar-coins" className="coin-chip" onClick={onOpenStore} type="button" title="Kedai Coin">
          <Coins size={16} />
          {profile.coins.toLocaleString()}
        </button>

        <button
          id="btn-topbar-sound"
          className="icon-btn"
          onClick={onToggleSound}
          type="button"
          title={profile.soundEnabled ? 'Matikan Bunyi' : 'Hidupkan Bunyi'}
        >
          {profile.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>
      </div>
    </header>
  );
}
