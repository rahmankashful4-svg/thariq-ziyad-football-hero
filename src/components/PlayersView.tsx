import { useState } from 'react';
import { ArrowUpCircle, Coins, Zap, Crosshair, Dumbbell, Shield, Heart, Sparkles } from 'lucide-react';
import type { PlayerCardData, PlayerStats } from '../types/game';
import { PlayerCard } from './PlayerCard';
import { TIER_COLORS } from '../data/catalog';

interface PlayersViewProps {
  players: PlayerCardData[];
  coins: number;
  onTrainStat: (playerId: string, statKey: keyof PlayerStats, cost: number) => void;
  onSellPlayer: (playerId: string) => void;
}

const STAT_META: Array<{ key: keyof PlayerStats; label: string; icon: React.ReactNode }> = [
  { key: 'speed', label: 'Speed', icon: <Zap size={14} color="#f5b82e" /> },
  { key: 'shooting', label: 'Shooting', icon: <Crosshair size={14} color="#ef4444" /> },
  { key: 'finishing', label: 'Finishing', icon: <Sparkles size={14} color="#fde047" /> },
  { key: 'dribbling', label: 'Dribbling', icon: <ArrowUpCircle size={14} color="#22c55e" /> },
  { key: 'strength', label: 'Strength', icon: <Dumbbell size={14} color="#fb923c" /> },
  { key: 'defending', label: 'Defending', icon: <Shield size={14} color="#38bdf8" /> },
  { key: 'stamina', label: 'Stamina', icon: <Heart size={14} color="#f43f5e" /> },
];

export function PlayersView({ players, coins, onTrainStat, onSellPlayer }: PlayersViewProps) {
  const owned = players.filter((p) => p.owned);
  const [selectedId, setSelectedId] = useState(owned[0]?.id || 'hero-thariq');
  const selected = owned.find((p) => p.id === selectedId) || owned[0];

  if (!selected) return null;
  const costPerTrain = 250 + selected.level * 35;
  const tierInfo = TIER_COLORS[selected.tier];
  const expPct = Math.min(100, Math.round((selected.exp / Math.max(1, selected.expToNext)) * 100));

  return (
    <div>
      <div className="section-head">
        <h2>Pemain &amp; Rank Up Evolution</h2>
        <span style={{ fontSize: '0.78rem', color: '#9eb5aa' }}>
          {owned.length} Pemain Dimiliki · Maksimum <b>100 OVR SUPER ICON</b>
        </span>
      </div>

      {/* Rank Tier Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
        {(['BRONZE', 'SILVER', 'GOLD', 'ELITE', 'LEGEND', 'ICON', 'SUPER ICON'] as const).map((tier) => (
          <span
            key={tier}
            style={{
              fontSize: '0.66rem',
              fontWeight: 800,
              padding: '4px 9px',
              borderRadius: 999,
              background: selected.tier === tier ? TIER_COLORS[tier].accent : 'rgba(255,255,255,0.06)',
              color: selected.tier === tier ? '#0f120e' : TIER_COLORS[tier].accent,
              border: `1px solid ${TIER_COLORS[tier].accent}55`,
            }}
          >
            {tier}
          </span>
        ))}
      </div>

      <div className="squad-layout">
        {/* Selected Hero Evolution Panel */}
        <div className="panel">
          <div style={{ display: 'grid', gridTemplateColumns: '155px 1fr', gap: 14, alignItems: 'center' }}>
            <PlayerCard player={selected} selected compact />
            <div>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: tierInfo.accent, letterSpacing: '0.1em' }}>
                {selected.tier} · {selected.position} #{selected.number}
              </span>
              <h3 className="display-title" style={{ fontSize: '2rem', marginTop: 2 }}>
                {selected.name}
              </h3>
              <div style={{ fontSize: '0.82rem', color: '#9eb5aa', margin: '4px 0 10px' }}>
                Level <b>{selected.level}</b> / 30 · Rating <b>{selected.ovr}</b> / 100
              </div>

              <div style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 4, display: 'flex', justifyContent: 'space-between' }}>
                <span>Kemajuan EXP</span>
                <span style={{ color: '#fde047' }}>
                  {selected.exp.toLocaleString()} / {selected.expToNext.toLocaleString()}
                </span>
              </div>
              <div className="stat-track" style={{ height: 10, marginBottom: 12 }}>
                <div className="stat-fill" style={{ width: `${expPct}%` }} />
              </div>

              {!selected.isHero && (
                <button
                  className="btn-ghost"
                  onClick={() => onSellPlayer(selected.id)}
                  type="button"
                  style={{ fontSize: '0.74rem', color: '#fca5a5' }}
                >
                  Jual Pemain (+{Math.round(selected.ovr * 32).toLocaleString()} Coin)
                </button>
              )}
              {selected.isHero && (
                <span style={{ fontSize: '0.72rem', color: '#86efac', fontWeight: 700 }}>
                  ★ Bintang Utama Rasmi (Tidak boleh dijual)
                </span>
              )}
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9eb5aa' }}>
                Latihan &amp; Naik Pangkat (+2 Stat &amp; +380 EXP)
              </span>
              <span style={{ fontSize: '0.78rem', color: '#fde047', fontWeight: 800 }}>
                <Coins size={13} style={{ verticalAlign: 'middle' }} /> {costPerTrain.toLocaleString()} / latihan
              </span>
            </div>

            {STAT_META.map((meta) => {
              const val = selected.stats[meta.key];
              const maxed = val >= 100;
              return (
                <div key={meta.key} className="stat-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', fontWeight: 700 }}>
                    {meta.icon}
                    {meta.label}
                  </div>
                  <div className="stat-track">
                    <div className="stat-fill" style={{ width: `${val}%` }} />
                  </div>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800, textAlign: 'right' }}>
                    {val}
                  </span>
                  <button
                    id={`btn-train-${meta.key}`}
                    className="btn-emerald"
                    style={{ padding: '5px 10px', fontSize: '0.82rem' }}
                    disabled={maxed || coins < costPerTrain}
                    onClick={() => onTrainStat(selected.id, meta.key, costPerTrain)}
                    type="button"
                  >
                    {maxed ? 'MAX' : '+2'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Owned Collection Grid */}
        <div>
          <div className="card-grid">
            {owned.map((p) => (
              <PlayerCard
                key={p.id}
                player={p}
                selected={p.id === selected.id}
                onClick={() => setSelectedId(p.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
