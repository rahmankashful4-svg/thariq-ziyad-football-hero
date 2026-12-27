import { useState } from 'react';
import { Shield, Crown, ArrowLeftRight } from 'lucide-react';
import type { FormationId, PlayerCardData, SquadConfig, TacticsId } from '../types/game';
import { FORMATION_SLOTS } from '../data/catalog';

interface SquadViewProps {
  players: PlayerCardData[];
  squad: SquadConfig;
  clubName: string;
  onChangeFormation: (f: FormationId) => void;
  onChangeTactics: (t: TacticsId) => void;
  onAssignSlot: (slotIdx: number, playerId: string) => void;
  onSetCaptain: (playerId: string) => void;
}

export function SquadView({
  players,
  squad,
  clubName,
  onChangeFormation,
  onChangeTactics,
  onAssignSlot,
  onSetCaptain,
}: SquadViewProps) {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const ownedPlayers = players.filter((p) => p.owned);
  const slots = FORMATION_SLOTS[squad.formation];

  const avgOvr = Math.round(
    slots.reduce((acc, _, idx) => {
      const pid = squad.slotAssignments[idx];
      const p = ownedPlayers.find((x) => x.id === pid);
      return acc + (p?.ovr || 75);
    }, 0) / slots.length
  );

  return (
    <div>
      <div className="section-head">
        <h2>Susunan Skuad — {clubName}</h2>
        <div className="coin-chip" style={{ fontSize: '1.05rem' }}>
          <Shield size={16} /> OVR {avgOvr}
        </div>
      </div>

      {/* Controls */}
      <div className="panel" style={{ marginBottom: 14, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#9eb5aa', textTransform: 'uppercase', marginBottom: 6 }}>
            Formasi Pasukan
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['4-3-3', '4-4-2', '3-5-2'] as FormationId[]).map((f) => (
              <button
                key={f}
                id={`btn-form-${f}`}
                className={`pill-tab ${squad.formation === f ? 'active' : ''}`}
                onClick={() => onChangeFormation(f)}
                type="button"
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#9eb5aa', textTransform: 'uppercase', marginBottom: 6 }}>
            Taktik Permainan
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(
              [
                ['attacking', 'Menyerang'],
                ['balanced', 'Seimbang'],
                ['defending', 'Bertahan'],
              ] as [TacticsId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                className={`pill-tab ${squad.tactics === id ? 'active' : ''}`}
                onClick={() => onChangeTactics(id)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="squad-layout">
        {/* Tactical Pitch */}
        <div>
          <div className="tactical-pitch">
            {slots.map((slot, idx) => {
              const pid = squad.slotAssignments[idx];
              const player = ownedPlayers.find((p) => p.id === pid) || ownedPlayers[0];
              const isCap = player?.id === squad.captainId;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`pitch-node ${selectedSlot === idx ? 'selected' : ''}`}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  onClick={() => setSelectedSlot(selectedSlot === idx ? null : idx)}
                >
                  <div style={{ position: 'relative' }}>
                    <div className="pitch-node-avatar">
                      {player?.portrait ? (
                        <img src={player.portrait} alt={player.shortName} />
                      ) : (
                        player?.shortName.slice(0, 2)
                      )}
                    </div>
                    {isCap && <span className="pitch-captain-badge">C</span>}
                  </div>
                  <div className="pitch-node-label">
                    {slot.label} · {player?.shortName} ({player?.ovr})
                  </div>
                </button>
              );
            })}
          </div>
          <p style={{ fontSize: '0.76rem', color: '#9eb5aa', textAlign: 'center', marginTop: 8 }}>
            Klik mana-mana pemain di padang untuk menukar posisi atau melantik Kapten.
          </p>
        </div>

        {/* Owned Players / Bench */}
        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 className="display-title" style={{ fontSize: '1.3rem' }}>
              {selectedSlot !== null
                ? `Pilih Pemain untuk Slot ${slots[selectedSlot].label}`
                : 'Senarai Pemain & Simpanan'}
            </h3>
            {selectedSlot !== null && (
              <button className="btn-ghost" onClick={() => setSelectedSlot(null)} type="button">
                Batal
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 440, overflowY: 'auto' }}>
            {ownedPlayers.map((p) => {
              const isCap = p.id === squad.captainId;
              const isInPitch = Object.values(squad.slotAssignments).includes(p.id);
              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 8,
                    borderRadius: 12,
                    background: isInPitch ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: '#1c3b2e',
                      display: 'grid',
                      placeItems: 'center',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 800,
                      flexShrink: 0,
                      border: '2px solid rgba(245,184,46,0.5)',
                    }}
                  >
                    {p.portrait ? (
                      <img src={p.portrait} alt={p.shortName} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
                    ) : (
                      p.shortName.slice(0, 2)
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                      {p.shortName}
                      <span style={{ color: '#f5b82e', fontSize: '0.75rem' }}>{p.ovr}</span>
                      {isCap && <Crown size={13} color="#fde047" />}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#9eb5aa' }}>
                      {p.position} · {p.tier} · {isInPitch ? 'Kesebelasan Utama' : 'Simpanan'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 5 }}>
                    {selectedSlot !== null ? (
                      <button
                        className="btn-emerald"
                        style={{ padding: '6px 10px', fontSize: '0.85rem' }}
                        onClick={() => {
                          onAssignSlot(selectedSlot, p.id);
                          setSelectedSlot(null);
                        }}
                        type="button"
                      >
                        <ArrowLeftRight size={13} /> LETAK
                      </button>
                    ) : (
                      <button
                        className="btn-ghost"
                        style={{ padding: '5px 9px', fontSize: '0.72rem', color: isCap ? '#fde047' : undefined }}
                        onClick={() => onSetCaptain(p.id)}
                        type="button"
                        disabled={isCap}
                      >
                        <Crown size={12} /> {isCap ? 'Kapten' : 'Lantik C'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
