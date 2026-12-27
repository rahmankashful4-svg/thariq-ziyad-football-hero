import { Play, Trophy, Target, Users, Swords, Compass, Shield, Flame, CheckCircle2, Star } from 'lucide-react';
import type { ActiveTab, CareerStage, MatchLaunchConfig, StadiumData, TeamData, UserProfile } from '../types/game';
import { STADIUMS, TEAMS } from '../data/catalog';

interface HomeViewProps {
  profile: UserProfile;
  career: CareerStage[];
  selectedTeam: TeamData;
  selectedStadium: StadiumData;
  onSelectTeam: (teamId: string) => void;
  onSelectStadium: (stadiumId: string) => void;
  onLaunchMatch: (config: MatchLaunchConfig) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export function HomeView({
  profile,
  career,
  selectedTeam,
  selectedStadium,
  onSelectTeam,
  onSelectStadium,
  onLaunchMatch,
  onNavigate,
}: HomeViewProps) {
  const nextCareer = career.find((c) => !c.completed) || career[career.length - 1];

  const quickLaunch = (mode: MatchLaunchConfig['mode'], extra?: Partial<MatchLaunchConfig>) => {
    const opp = TEAMS.find((t) => t.id !== selectedTeam.id && t.category === 'national') || TEAMS[1];
    onLaunchMatch({
      mode,
      homeTeamId: selectedTeam.id,
      awayTeamId: extra?.awayTeamId || opp.id,
      stadiumId: selectedStadium.id,
      durationSeconds: mode === 'duel_1v1' ? 60 : mode === 'training' ? 999 : 90,
      difficulty: extra?.difficulty ?? 0.62,
      playerCount: extra?.playerCount ?? 1,
      p2Human: extra?.p2Human ?? false,
      careerStageId: extra?.careerStageId,
    });
  };

  return (
    <div>
      {/* Hero Banner with Thariq Ziyad, Hiraki & Anas */}
      <section
        className="hero-banner"
        style={{
          backgroundImage:
            "linear-gradient(95deg, rgba(6, 17, 13, 0.96) 0%, rgba(7, 20, 15, 0.78) 54%, rgba(7, 17, 13, 0.55) 100%), url('./images/stadium.jpg')",
        }}
      >
        <div>
          <div className="hero-kicker">
            <Flame size={14} /> EDISI 3D • 1–4 PEMAIN
          </div>
          <h1 className="hero-title">
            THARIQ <span>ZIYAD</span>
            <br />
            FOOTBALL HERO
          </h1>
          <p className="hero-desc">
            Kawal <b>Thariq Ziyad</b>, <b>Hiraki</b> dan <b>Anas</b> di stadium 3D sebenar! Bina skuad impian, rank up hingga <b>SUPER ICON 100 OVR</b>, cipta liga sendiri dan lawan rakan.
          </p>
          <div className="hero-actions">
            <button
              id="btn-hero-quickplay"
              className="btn-primary"
              onClick={() => quickLaunch('quick_5v5')}
              type="button"
            >
              <Play size={18} fill="currentColor" />
              MAIN SEKARANG (5v5)
            </button>
            <button
              id="btn-hero-penalty"
              className="btn-emerald"
              onClick={() => quickLaunch('penalty')}
              type="button"
            >
              <Target size={18} />
              PENALTI 3D
            </button>
          </div>
        </div>

        <div className="hero-trio">
          <div className="hero-trio-item" onClick={() => onNavigate('players')} role="button" tabIndex={0}>
            <img src="./images/hiraki.jpg" alt="Hiraki" />
            <div className="hero-trio-caption">
              HIRAKI
              <small>#7 · RW</small>
            </div>
          </div>
          <div className="hero-trio-item center" onClick={() => onNavigate('players')} role="button" tabIndex={0}>
            <img src="./images/thariq.jpg" alt="Thariq Ziyad" />
            <div className="hero-trio-caption">
              THARIQ
              <small>#10 · ST CAPTAIN</small>
            </div>
          </div>
          <div className="hero-trio-item" onClick={() => onNavigate('players')} role="button" tabIndex={0}>
            <img src="./images/anas.jpg" alt="Anas" />
            <div className="hero-trio-caption">
              ANAS
              <small>#8 · CAM</small>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Team & Stadium Selector */}
      <div className="panel" style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#9eb5aa', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Pasukan Negara / Kelab ({selectedTeam.flag} {selectedTeam.name})
          </label>
          <select
            id="select-home-team"
            className="field-select"
            value={profile.selectedTeamId}
            onChange={(e) => onSelectTeam(e.target.value)}
          >
            <optgroup label="Pasukan Kebangsaan">
              {TEAMS.filter((t) => t.category === 'national').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.flag} {t.name} ({t.rating} OVR)
                </option>
              ))}
            </optgroup>
            <optgroup label="Pasukan Kelab">
              {TEAMS.filter((t) => t.category === 'club').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.flag} {t.name} ({t.rating} OVR)
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#9eb5aa', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Stadium Perlawanan
          </label>
          <select
            id="select-stadium"
            className="field-select"
            value={profile.selectedStadiumId}
            onChange={(e) => onSelectStadium(e.target.value)}
          >
            {STADIUMS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.location}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Game Modes */}
      <div className="section-head">
        <h2>Mod Permainan 3D</h2>
        <span style={{ fontSize: '0.78rem', color: '#9eb5aa' }}>Semua mod boleh terus dimainkan!</span>
      </div>

      <div className="mode-grid">
        <button id="btn-mode-5v5" className="mode-card" onClick={() => quickLaunch('quick_5v5')} type="button">
          <span className="mode-tag">LIVE 3D</span>
          <div className="mode-card-icon"><Play size={22} /></div>
          <h3>Quick Match 5v5</h3>
          <p>Aksi bola sepak penuh bersama Thariq, Hiraki, Anas &amp; penjaga gol AI.</p>
        </button>

        <button id="btn-mode-1v1" className="mode-card" onClick={() => quickLaunch('duel_1v1')} type="button">
          <span className="mode-tag">PANTAS</span>
          <div className="mode-card-icon"><Swords size={22} /></div>
          <h3>Duel 1 Lawan 1</h3>
          <p>Uji gelecek &amp; penyudah Thariq terus menentang penyerang lawan.</p>
        </button>

        <button id="btn-mode-penalty" className="mode-card" onClick={() => quickLaunch('penalty')} type="button">
          <span className="mode-tag">REKOD: {profile.penaltiesHighScore}</span>
          <div className="mode-card-icon"><Target size={22} /></div>
          <h3>Penalty Challenge</h3>
          <p>5 sepakan penalti 3D dengan sasaran &amp; kiper AI yang menyelam.</p>
        </button>

        <button
          id="btn-mode-career"
          className="mode-card"
          onClick={() =>
            quickLaunch('career', {
              awayTeamId: nextCareer.opponentTeamId,
              difficulty: nextCareer.opponentStrength,
              careerStageId: nextCareer.id,
            })
          }
          type="button"
        >
          <span className="mode-tag">TAHAP {nextCareer.order}/6</span>
          <div className="mode-card-icon"><Trophy size={22} /></div>
          <h3>Career Mode</h3>
          <p>{nextCareer.title} — +{nextCareer.rewardCoins.toLocaleString()} Coin &amp; Trofi!</p>
        </button>

        <button
          id="btn-mode-multi"
          className="mode-card"
          onClick={() => onNavigate('friends')}
          type="button"
        >
          <span className="mode-tag">1–4P</span>
          <div className="mode-card-icon"><Users size={22} /></div>
          <h3>Multiplayer &amp; Bilik</h3>
          <p>Cipta kod bilik, jemput kawan, atau main 2P tempatan satu skrin!</p>
        </button>

        <button id="btn-mode-training" className="mode-card" onClick={() => quickLaunch('training')} type="button">
          <span className="mode-tag">+EXP</span>
          <div className="mode-card-icon"><Compass size={22} /></div>
          <h3>Training Ground</h3>
          <p>Padang latihan bebas untuk asah dribble, passing &amp; rembatan padu.</p>
        </button>
      </div>

      {/* Career Journey Strip */}
      <div className="section-head">
        <h2>Perjalanan Kerjaya Thariq Ziyad</h2>
        <button className="btn-ghost" onClick={() => onNavigate('league')} type="button">
          <Shield size={14} /> Liga &amp; Piala
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
        {career.map((stage) => {
          const opp = TEAMS.find((t) => t.id === stage.opponentTeamId) || TEAMS[1];
          return (
            <button
              key={stage.id}
              className="panel"
              style={{
                textAlign: 'left',
                borderColor: stage.completed ? 'rgba(34,197,94,0.45)' : stage.id === nextCareer.id ? 'rgba(245,184,46,0.55)' : undefined,
              }}
              onClick={() =>
                quickLaunch('career', {
                  awayTeamId: stage.opponentTeamId,
                  difficulty: stage.opponentStrength,
                  careerStageId: stage.id,
                })
              }
              type="button"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: stage.completed ? '#86efac' : '#f5b82e', letterSpacing: '0.08em' }}>
                  PERINGKAT {stage.order}
                </span>
                {stage.completed ? (
                  <CheckCircle2 size={16} color="#22c55e" />
                ) : (
                  <span style={{ fontSize: '0.75rem' }}>{opp.flag}</span>
                )}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, textTransform: 'uppercase' }}>
                {stage.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#9eb5aa', margin: '3px 0 8px' }}>
                Lawan: {opp.name}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem' }}>
                <span style={{ color: '#fde047', fontWeight: 700 }}>🪙 {stage.rewardCoins.toLocaleString()}</span>
                <span style={{ display: 'flex', gap: 2 }}>
                  {[1, 2, 3].map((n) => (
                    <Star key={n} size={12} fill={n <= stage.stars ? '#f5b82e' : 'none'} color={n <= stage.stars ? '#f5b82e' : '#4b6359'} />
                  ))}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
