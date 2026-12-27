import { Sparkles } from 'lucide-react';
import type { PlayerCardData } from '../types/game';
import { PlayerCard } from './PlayerCard';

interface PackRevealModalProps {
  player: PlayerCardData;
  title?: string;
  onClose: () => void;
}

export function PackRevealModal({ player, title = 'TAHNIAH! PEMAIN BAHARU', onClose }: PackRevealModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#fde047', fontWeight: 800, fontSize: '0.82rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
          <Sparkles size={16} />
          {title}
        </div>
        <h2 className="display-title" style={{ fontSize: '2.1rem', marginBottom: 14 }}>
          {player.name}
        </h2>
        <div style={{ maxWidth: 230, margin: '0 auto 18px' }}>
          <PlayerCard player={player} selected />
        </div>
        <p style={{ color: '#9eb5aa', fontSize: '0.85rem', margin: '0 0 18px' }}>
          Pemain ini telah dimasukkan ke dalam koleksi <b>SKUAD &amp; PEMAIN</b> anda.
        </p>
        <button id="btn-pack-reveal-close" className="btn-primary" style={{ width: '100%' }} onClick={onClose} type="button">
          TERUSKAN
        </button>
      </div>
    </div>
  );
}
