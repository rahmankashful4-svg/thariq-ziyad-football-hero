import { useState } from 'react';
import { Trophy, Plus, Play, Copy, CheckCircle2 } from 'lucide-react';
import type { CustomLeague, MatchLaunchConfig, TournamentState, UserProfile } from '../types/game';
import { TEAMS } from '../data/catalog';

interface LeagueCupViewProps {
  profile: UserProfile;
  leagues: CustomLeague[];
  activeTournament: TournamentState | null;
  onCreateLeague: (name: string, size: 4 | 8 | 16) => void;
  onStartTournament: (name: string, icon: string, prizeCoins: number) => void;
  onLaunchMatch: (config: MatchLaunchConfig) => void;
  onToast: (msg: string) => void;
}

const CUPS = [
  { name: 'World Cup Hero', icon: '🌍', prize: 12000, desc: 'Kejohanan dunia kalah mati: Suku Akhir → Separuh Akhir → Final.' },
  { name: 'Asian Cup Elite', icon: '🌏', prize: 6500, desc: 'Pertarungan pasukan terbaik benua Asia.' },
  { name: 'Piala Malaysia Hero', icon: '🇲🇾', prize: 4500, desc: 'Trofi kebanggaan kelab Malaysia bersama Thariq!' },
  { name: 'Champions Cup', icon: '⭐', prize: 9000, desc: 'Kelab gergasi dalam kejohanan berprestij.' },
];

export function LeagueCupView({
  profile,
  leagues,
  activeTournament,
  onCreateLeague,
  onStartTournament,
  onLaunchMatch,
  onToast,
}: LeagueCupViewProps) {
  const [subTab, setSubTab] = useState<'league' | 'cup'>('league');
  const [leagueName, setLeagueName] = useState('Liga Thariq & Kawan');
  const [leagueSize, setLeagueSize] = useState<4 | 8 | 16>(4);

  const activeLeague = leagues[0];
  const nextUserFixture = activeLeague?.fixtures.find(
    (f) => !f.played && (f.homeId === 'USER' || f.awayId === 'USER')
  );
  const nextTourMatch = activeTournament?.matches.find(
    (m) => (m.homeIsUser || m.awayIsUser) && !m.winner
  );

  const playLeagueFixture = () => {
    if (!nextUserFixture) return;
    const oppId = nextUserFixture.homeId === 'USER' ? nextUserFixture.awayId : nextUserFixture.homeId;
    onLaunchMatch({
      mode: 'league',
      homeTeamId: profile.selectedTeamId,
      awayTeamId: oppId === 'USER' ? 'bra' : oppId,
      stadiumId: profile.selectedStadiumId,
      durationSeconds: 75,
      difficulty: 0.65,
      playerCount: 1,
      leagueFixtureId: nextUserFixture.id,
    });
  };

  const playTourMatch = () => {
    if (!nextTourMatch) return;
    onLaunchMatch({
      mode: 'tournament',
      homeTeamId: profile.selectedTeamId,
      awayTeamId: nextTourMatch.opponentTeamId || 'bra',
      stadiumId: profile.selectedStadiumId,
      durationSeconds: 75,
      difficulty: nextTourMatch.round === 'FINAL' ? 0.85 : nextTourMatch.round === 'SF' ? 0.72 : 0.58,
      playerCount: 1,
      tournamentMatchId: nextTourMatch.id,
    });
  };

  return (
    <div>
      <div className="section-head">
        <h2>Liga Sendiri &amp; Kejohanan Piala</h2>
      </div>

      <div className="pill-tabs">
        <button id="tab-custom-league" className={`pill-tab ${subTab === 'league' ? 'active' : ''}`} onClick={() => setSubTab('league')} type="button">
          Liga Sendiri ({leagues.length})
        </button>
        <button id="tab-tournaments" className={`pill-tab ${subTab === 'cup' ? 'active' : ''}`} onClick={() => setSubTab('cup')} type="button">
          Piala &amp; Kejohanan
        </button>
      </div>

      {subTab === 'league' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Create League Card */}
          <div className="panel">
            <h3 className="display-title" style={{ fontSize: '1.45rem', marginBottom: 10 }}>
              Cipta Liga Sendiri
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#9eb5aa', marginBottom: 4 }}>
                  Nama Liga
                </label>
                <input
                  id="input-league-name"
                  className="field-input"
                  value={leagueName}
                  onChange={(e) => setLeagueName(e.target.value)}
                  maxLength={28}
                  placeholder="Contoh: Liga Kawan Taman"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#9eb5aa', marginBottom: 4 }}>
                  Bilangan Pasukan
                </label>
                <select
                  id="select-league-size"
                  className="field-select"
                  value={leagueSize}
                  onChange={(e) => setLeagueSize(Number(e.target.value) as 4 | 8 | 16)}
                >
                  <option value={4}>4 Pasukan (Pantas)</option>
                  <option value={8}>8 Pasukan (Sederhana)</option>
                  <option value={16}>16 Pasukan (Liga Besar)</option>
                </select>
              </div>
              <button
                id="btn-create-league"
                className="btn-primary"
                onClick={() => onCreateLeague(leagueName, leagueSize)}
                type="button"
              >
                <Plus size={18} /> CIPTA LIGA
              </button>
            </div>
          </div>

          {activeLeague && (
            <div className="panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div>
                  <h3 className="display-title" style={{ fontSize: '1.7rem' }}>
                    {activeLeague.name}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: '#9eb5aa' }}>
                    Kod Jemputan: <b style={{ color: '#fde047' }}>{activeLeague.code}</b> · {activeLeague.size} Pasukan
                    {activeLeague.finished && activeLeague.championName && (
                      <span style={{ color: '#86efac', fontWeight: 800 }}> · 🏆 Juara: {activeLeague.championName}</span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeLeague.code).catch(() => {});
                      onToast(`Kod liga ${activeLeague.code} disalin!`);
                    }}
                    type="button"
                  >
                    <Copy size={14} /> Salin Kod
                  </button>
                  {nextUserFixture && (
                    <button className="btn-emerald" onClick={playLeagueFixture} type="button">
                      <Play size={15} fill="currentColor" /> MAIN PUSINGAN {nextUserFixture.round}
                    </button>
                  )}
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Pasukan</th>
                      <th>P</th>
                      <th>M</th>
                      <th>S</th>
                      <th>K</th>
                      <th>J</th>
                      <th>B</th>
                      <th>Mata</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeLeague.standings.map((row, i) => (
                      <tr key={row.teamId} className={row.isUser ? 'is-user' : ''}>
                        <td>{i + 1}</td>
                        <td>
                          {row.flag} {row.name}
                        </td>
                        <td>{row.played}</td>
                        <td>{row.won}</td>
                        <td>{row.drawn}</td>
                        <td>{row.lost}</td>
                        <td>{row.gf}</td>
                        <td>{row.ga}</td>
                        <td style={{ color: '#fde047', fontWeight: 800 }}>{row.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {nextUserFixture && (
                <div style={{ marginTop: 12, fontSize: '0.8rem', color: '#cfe0d8', background: 'rgba(255,255,255,0.04)', padding: 10, borderRadius: 10 }}>
                  Perlawanan Seterusnya (Pusingan {nextUserFixture.round}):{' '}
                  <b>
                    {nextUserFixture.homeId === 'USER'
                      ? profile.clubName
                      : TEAMS.find((t) => t.id === nextUserFixture.homeId)?.name}{' '}
                    vs{' '}
                    {nextUserFixture.awayId === 'USER'
                      ? profile.clubName
                      : TEAMS.find((t) => t.id === nextUserFixture.awayId)?.name}
                  </b>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === 'cup' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {activeTournament && (
            <div className="panel" style={{ borderColor: 'rgba(245,184,46,0.5)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fde047', letterSpacing: '0.08em' }}>
                    {activeTournament.status === 'won'
                      ? '🏆 JUARA KEJOHANAN!'
                      : activeTournament.status === 'eliminated'
                      ? 'TERKELUAR — CUBA LAGI'
                      : 'KEJOHANAN SEDANG BERLANGSUNG'}
                  </span>
                  <h3 className="display-title" style={{ fontSize: '1.8rem' }}>
                    {activeTournament.trophyIcon} {activeTournament.name}
                  </h3>
                </div>
                {nextTourMatch && activeTournament.status === 'active' && (
                  <button className="btn-primary" onClick={playTourMatch} type="button">
                    <Play size={16} fill="currentColor" /> MAIN {nextTourMatch.round}
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {activeTournament.matches.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: 10,
                      borderRadius: 12,
                      background: m.homeIsUser || m.awayIsUser ? 'rgba(245,184,46,0.12)' : 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#9eb5aa', marginBottom: 4 }}>
                      {m.round} {m.winner && <CheckCircle2 size={12} color="#22c55e" style={{ verticalAlign: 'middle' }} />}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: m.winner === 'home' ? 800 : 500 }}>
                      <span>{m.homeFlag} {m.homeName}</span>
                      <span>{m.homeGoals ?? '-'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: m.winner === 'away' ? 800 : 500 }}>
                      <span>{m.awayFlag} {m.awayName}</span>
                      <span>{m.awayGoals ?? '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mode-grid">
            {CUPS.map((cup) => (
              <div key={cup.name} className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '2rem', marginBottom: 4 }}>{cup.icon}</div>
                  <h3 className="display-title" style={{ fontSize: '1.5rem' }}>{cup.name}</h3>
                  <p style={{ fontSize: '0.78rem', color: '#9eb5aa', margin: '4px 0 8px' }}>{cup.desc}</p>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#fde047' }}>
                    <Trophy size={13} style={{ verticalAlign: 'middle' }} /> Hadiah: {cup.prize.toLocaleString()} Coin
                  </div>
                </div>
                <button
                  className="btn-emerald"
                  style={{ width: '100%' }}
                  onClick={() => onStartTournament(cup.name, cup.icon, cup.prize)}
                  type="button"
                >
                  SERTAI PIALA
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
