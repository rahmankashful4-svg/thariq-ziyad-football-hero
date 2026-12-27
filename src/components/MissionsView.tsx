import { useState } from 'react';
import { Gift, Trophy, Target, User, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { MissionItem, TrophyRecord, UserProfile } from '../types/game';
import { DAILY_LOGIN_REWARDS, GLOBAL_LEADERBOARD } from '../data/catalog';
import { getNameCooldownDays } from '../data/safety';

interface MissionsViewProps {
  profile: UserProfile;
  missions: MissionItem[];
  trophies: TrophyRecord[];
  onClaimMission: (missionId: string) => void;
  onClaimDaily: () => void;
  onUpdateProfileNames: (displayName: string, clubName: string) => void;
  onToggleTouchControls: () => void;
}

export function MissionsView({
  profile,
  missions,
  trophies,
  onClaimMission,
  onClaimDaily,
  onUpdateProfileNames,
  onToggleTouchControls,
}: MissionsViewProps) {
  const [subTab, setSubTab] = useState<'missions' | 'rewards' | 'trophies' | 'profile'>('missions');
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [clubInput, setClubInput] = useState(profile.clubName);

  const today = new Date().toISOString().slice(0, 10);
  const dailyClaimed = profile.lastLoginDate === today;
  const cooldownDays = getNameCooldownDays(profile.lastNameChangeAt);

  return (
    <div>
      <div className="section-head">
        <h2>Misi, Hadiah, Trofi &amp; Profil</h2>
      </div>

      <div className="pill-tabs">
        <button id="tab-missions" className={`pill-tab ${subTab === 'missions' ? 'active' : ''}`} onClick={() => setSubTab('missions')} type="button">
          <Target size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Misi
        </button>
        <button id="tab-rewards" className={`pill-tab ${subTab === 'rewards' ? 'active' : ''}`} onClick={() => setSubTab('rewards')} type="button">
          <Gift size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Hadiah Harian
        </button>
        <button id="tab-trophies" className={`pill-tab ${subTab === 'trophies' ? 'active' : ''}`} onClick={() => setSubTab('trophies')} type="button">
          <Trophy size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Trofi &amp; Ranking
        </button>
        <button id="tab-profile" className={`pill-tab ${subTab === 'profile' ? 'active' : ''}`} onClick={() => setSubTab('profile')} type="button">
          <User size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Edit Profil
        </button>
      </div>

      {subTab === 'missions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {missions.map((m) => {
            const done = m.progress >= m.target;
            const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
            return (
              <div key={m.id} className="panel" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#f5b82e', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {m.category}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>{m.title}</div>
                  <div style={{ fontSize: '0.76rem', color: '#9eb5aa', marginBottom: 6 }}>{m.description}</div>
                  <div className="stat-track" style={{ maxWidth: 320 }}>
                    <div className="stat-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#cfe0d8', marginTop: 3 }}>
                    {m.progress} / {m.target}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fde047', marginBottom: 6 }}>
                    🪙 {m.rewardCoins.toLocaleString()} {m.rewardPackId ? '+ PEK!' : ''}
                  </div>
                  {m.claimed ? (
                    <span style={{ color: '#22c55e', fontWeight: 800, fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={14} /> DITEBUS
                    </span>
                  ) : (
                    <button
                      className="btn-primary"
                      style={{ padding: '7px 14px', fontSize: '0.92rem' }}
                      disabled={!done}
                      onClick={() => onClaimMission(m.id)}
                      type="button"
                    >
                      TEBUS
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'rewards' && (
        <div className="panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 className="display-title" style={{ fontSize: '1.6rem' }}>Hadiah Log Masuk 7 Hari</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9eb5aa' }}>
                Log masuk setiap hari untuk ganjaran Coin, Pek Emas &amp; Pek Elite!
              </p>
            </div>
            <button id="btn-claim-daily" className="btn-primary" disabled={dailyClaimed} onClick={onClaimDaily} type="button">
              <Gift size={16} /> {dailyClaimed ? 'SUDAH DITEBUS HARI INI' : `TEBUS HARI ${profile.dailyLoginDay}`}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))', gap: 8 }}>
            {DAILY_LOGIN_REWARDS.map((r) => {
              const isCurrent = r.day === profile.dailyLoginDay && !dailyClaimed;
              const isDone = r.day < profile.dailyLoginDay || (dailyClaimed && r.day === profile.dailyLoginDay - 1);
              return (
                <div
                  key={r.day}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    textAlign: 'center',
                    background: isCurrent ? 'rgba(245,184,46,0.18)' : isDone ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.04)',
                    border: isCurrent ? '2px solid #f5b82e' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#9eb5aa' }}>HARI {r.day}</div>
                  <div style={{ fontSize: '1.4rem', margin: '4px 0' }}>{r.packId ? '🎁' : '🪙'}</div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: isCurrent ? '#fde047' : undefined }}>
                    {r.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'trophies' && (
        <div className="squad-layout">
          <div className="panel">
            <h3 className="display-title" style={{ fontSize: '1.5rem', marginBottom: 12 }}>Bilik Trofi ({trophies.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
              {trophies.map((t) => (
                <div key={t.id} style={{ padding: 12, borderRadius: 12, background: 'rgba(245,184,46,0.08)', border: '1px solid rgba(245,184,46,0.35)', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.1rem' }}>{t.icon}</div>
                  <div style={{ fontWeight: 800, fontSize: '0.8rem', marginTop: 4 }}>{t.name}</div>
                  <div style={{ fontSize: '0.68rem', color: '#9eb5aa' }}>{t.category}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h3 className="display-title" style={{ fontSize: '1.5rem', marginBottom: 12 }}>Ranking Dunia</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Pemain</th>
                  <th>Kelab</th>
                  <th>Mata</th>
                </tr>
              </thead>
              <tbody>
                {GLOBAL_LEADERBOARD.map((r) => (
                  <tr key={r.rank}>
                    <td style={{ fontWeight: 800, color: r.rank <= 3 ? '#fde047' : undefined }}>{r.rank}</td>
                    <td>{r.flag} {r.name}</td>
                    <td style={{ color: '#9eb5aa' }}>{r.club}</td>
                    <td style={{ fontWeight: 800, color: '#86efac' }}>{r.points}</td>
                  </tr>
                ))}
                <tr className="is-user">
                  <td>—</td>
                  <td>🇲🇾 {profile.displayName} (Anda)</td>
                  <td>{profile.clubName}</td>
                  <td style={{ color: '#fde047' }}>{profile.rankPoints}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'profile' && (
        <div className="squad-layout">
          <div className="panel">
            <h3 className="display-title" style={{ fontSize: '1.55rem', marginBottom: 10 }}>
              Edit Nama &amp; Kelab
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#9eb5aa', marginTop: 0 }}>
              ID Akaun kekal: <b style={{ color: '#fde047' }}>{profile.playerCode}</b> · Nama watak rasmi <b>Thariq Ziyad</b> dikekalkan.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#9eb5aa', marginBottom: 4 }}>
                  Nama Profil Pemain
                </label>
                <input className="field-input" value={nameInput} onChange={(e) => setNameInput(e.target.value)} maxLength={20} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#9eb5aa', marginBottom: 4 }}>
                  Nama Kelab Sendiri
                </label>
                <input className="field-input" value={clubInput} onChange={(e) => setClubInput(e.target.value)} maxLength={24} />
              </div>
              {cooldownDays > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: '#fcd34d' }}>
                  <ShieldAlert size={14} /> Boleh tukar nama sekali lagi dalam {cooldownDays} hari.
                </div>
              )}
              <button
                className="btn-primary"
                disabled={cooldownDays > 0}
                onClick={() => onUpdateProfileNames(nameInput, clubInput)}
                type="button"
              >
                SIMPAN NAMA (Had 7 Hari)
              </button>
            </div>
          </div>

          <div className="panel">
            <h3 className="display-title" style={{ fontSize: '1.55rem', marginBottom: 12 }}>Statistik &amp; Tetapan</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 14 }}>
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: '0.68rem', color: '#9eb5aa' }}>PERLAWANAN</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>{profile.matchesPlayed}</div>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: '0.68rem', color: '#9eb5aa' }}>MENANG / SERI / KALAH</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>
                  {profile.wins} / {profile.draws} / {profile.losses}
                </div>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: '0.68rem', color: '#9eb5aa' }}>GOL DIJARINGKAN</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: '#fde047' }}>{profile.goalsScored}</div>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: '0.68rem', color: '#9eb5aa' }}>REKOD PENALTI</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: '#86efac' }}>{profile.penaltiesHighScore}</div>
              </div>
            </div>

            <button className="btn-secondary" style={{ width: '100%' }} onClick={onToggleTouchControls} type="button">
              Kawalan Sentuh di Skrin Desktop: {profile.showTouchControls ? 'SENTIASA PAPAR' : 'AUTO (TELEFON)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
