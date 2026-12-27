import { useEffect, useState } from 'react';
import {
  Home,
  Shield,
  Users,
  ShoppingBag,
  Trophy,
  MessageCircle,
  Gift,
  Coins,
  Sparkles,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import type {
  ActiveTab,
  FormationId,
  GameSaveState,
  MatchLaunchConfig,
  MatchResultSummary,
  PackItem,
  PlayerCardData,
  PlayerStats,
  TacticsId,
} from './types/game';
import {
  applyMatchResult,
  buildRoundRobinLeague,
  claimDailyLoginReward,
  createTournament,
  generatePackPull,
  loadGameState,
  saveGameState,
  trainPlayerStat,
  updateFormation,
  updateProfileNames,
  updateTactics,
} from './state/store';
import { createStadiumById, createTeamById, FORMATION_SLOTS } from './data/catalog';
import { sanitizeSafeText } from './data/safety';
import { soundEngine } from './game/sound';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { SquadView } from './components/SquadView';
import { PlayersView } from './components/PlayersView';
import { StoreView } from './components/StoreView';
import { LeagueCupView } from './components/LeagueCupView';
import { FriendsView } from './components/FriendsView';
import { MissionsView } from './components/MissionsView';
import { MatchView } from './components/MatchView';
import { PackRevealModal } from './components/PackRevealModal';

export default function App() {
  const [state, setState] = useState<GameSaveState>(() => loadGameState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activeMatch, setActiveMatch] = useState<MatchLaunchConfig | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResultSummary | null>(null);
  const [revealedPlayer, setRevealedPlayer] = useState<{ player: PlayerCardData; title?: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<(Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    saveGameState(state);
  }, [state]);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> });
    };
    const onInstalled = () => {
      setIsStandalone(true);
      setInstallPrompt(null);
      setShowInstallGuide(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        showToast('Aplikasi sedang dipasang ke telefon anda!');
      }
      setInstallPrompt(null);
    } else {
      setShowInstallGuide(true);
    }
  };

  useEffect(() => {
    soundEngine.setEnabled(state.profile.soundEnabled);
  }, [state.profile.soundEnabled]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const selectedTeam = createTeamById(state.profile.selectedTeamId);
  const selectedStadium = createStadiumById(state.profile.selectedStadiumId);
  const equippedJersey = state.gear.find((g) => g.id === state.profile.equippedJerseyId) || state.gear[0];
  const equippedBoots = state.gear.find((g) => g.id === state.profile.equippedBootsId) || state.gear[5];

  // Get 5 active squad players for 3D pitch (always ensuring Thariq, Hiraki, Anas shine first!)
  const getSquadPlayersForMatch = (): PlayerCardData[] => {
    const slots = FORMATION_SLOTS[state.squad.formation];
    const picked: PlayerCardData[] = [];
    for (let i = 0; i < slots.length; i++) {
      const pid = state.squad.slotAssignments[i];
      const p = state.players.find((x) => x.id === pid && x.owned);
      if (p) picked.push(p);
    }
    const owned = state.players.filter((p) => p.owned);
    return picked.length >= 5 ? picked : owned.slice(0, 5);
  };

  const handleToggleSound = () => {
    setState((prev) => {
      const next = !prev.profile.soundEnabled;
      soundEngine.setEnabled(next);
      return { ...prev, profile: { ...prev.profile, soundEnabled: next } };
    });
  };

  const handleLaunchMatch = (config: MatchLaunchConfig) => {
    soundEngine.playClick();
    setMatchResult(null);
    setActiveMatch(config);
  };

  const handleMatchEnd = (summary: MatchResultSummary) => {
    setActiveMatch(null);
    setState((prev) => applyMatchResult(prev, summary));
    setMatchResult(summary);
    if (summary.won) soundEngine.playPackFanfare();
    else soundEngine.playCoin();
  };

  const handleTrainStat = (playerId: string, statKey: keyof PlayerStats, cost: number) => {
    const res = trainPlayerStat(state, playerId, statKey, cost);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    soundEngine.playCoin();
    showToast(res.leveledUp ? 'LEVEL UP! Pangkat pemain meningkat! 🔥' : `Stat ${statKey.toUpperCase()} +2!`);
  };

  const handleSellPlayer = (playerId: string) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p || p.isHero) return;
    const refund = Math.round(p.ovr * 32);
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, coins: prev.profile.coins + refund },
      players: prev.players.map((x) => (x.id === playerId ? { ...x, owned: false } : x)),
    }));
    soundEngine.playCoin();
    showToast(`${p.shortName} dijual (+${refund.toLocaleString()} Coin).`);
  };

  const handleBuyPack = (pack: PackItem) => {
    if (state.profile.coins < pack.price) {
      showToast('Coin tidak mencukupi!');
      return;
    }
    const existingOwnedIds = new Set(state.players.filter((p) => p.owned).map((p) => p.id));
    const pulled = generatePackPull(pack, existingOwnedIds);
    setState((prev) => {
      const existsInList = prev.players.some((p) => p.id === pulled.id);
      const players = existsInList
        ? prev.players.map((p) => (p.id === pulled.id ? { ...p, owned: true } : p))
        : [pulled, ...prev.players];
      return {
        ...prev,
        profile: { ...prev.profile, coins: prev.profile.coins - pack.price },
        players,
      };
    });
    soundEngine.playPackFanfare();
    setRevealedPlayer({ player: pulled, title: `TERBUKA: ${pack.name}` });
  };

  const handleBuyPlayer = (player: PlayerCardData, isMarket = false) => {
    const price = isMarket ? player.listingPrice || player.price : player.price;
    if (state.profile.coins < price) {
      showToast('Coin tidak mencukupi!');
      return;
    }
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, coins: prev.profile.coins - price },
      players: isMarket
        ? [{ ...player, owned: true, isListedOnMarket: false }, ...prev.players]
        : prev.players.map((p) => (p.id === player.id ? { ...p, owned: true } : p)),
      marketListings: isMarket ? prev.marketListings.filter((m) => m.id !== player.id) : prev.marketListings,
    }));
    soundEngine.playPackFanfare();
    setRevealedPlayer({ player: { ...player, owned: true }, title: 'PEMBELIAN BERJAYA!' });
  };

  const handleBuyOrEquipGear = (gearId: string) => {
    const item = state.gear.find((g) => g.id === gearId);
    if (!item) return;
    if (!item.owned && state.profile.coins < item.price) {
      showToast('Coin tidak mencukupi!');
      return;
    }
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        coins: item.owned ? prev.profile.coins : prev.profile.coins - item.price,
        equippedJerseyId: item.type === 'jersey' ? item.id : prev.profile.equippedJerseyId,
        equippedBootsId: item.type === 'boots' ? item.id : prev.profile.equippedBootsId,
      },
      gear: prev.gear.map((g) => (g.id === gearId ? { ...g, owned: true } : g)),
    }));
    soundEngine.playCoin();
    showToast(`${item.name} dipakai pada watak 3D!`);
  };

  const handleAssignSlot = (slotIdx: number, playerId: string) => {
    setState((prev) => {
      const nextMap = { ...prev.squad.slotAssignments, [slotIdx]: playerId };
      const uniqueIds = Array.from(new Set(Object.values(nextMap)));
      return {
        ...prev,
        squad: { ...prev.squad, slotAssignments: nextMap, activeIds: uniqueIds.slice(0, 5) },
      };
    });
    soundEngine.playClick();
    showToast('Susunan skuad dikemaskini!');
  };

  const handleCreateLeague = (name: string, size: 4 | 8 | 16) => {
    const check = sanitizeSafeText(name, 28);
    if (check.blocked || check.clean.length < 3) {
      showToast('Sila guna nama liga yang sopan (minimum 3 huruf).');
      return;
    }
    const league = buildRoundRobinLeague(check.clean, size, state.profile.clubName, selectedTeam.flag);
    setState((prev) => ({ ...prev, leagues: [league, ...prev.leagues] }));
    soundEngine.playPackFanfare();
    showToast(`Liga "${check.clean}" berjaya dicipta!`);
  };

  const handleStartTournament = (name: string, icon: string, prizeCoins: number) => {
    const tour = createTournament(name, icon, prizeCoins, state.profile.clubName, selectedTeam.flag);
    setState((prev) => ({ ...prev, activeTournament: tour }));
    soundEngine.playClick();
    showToast(`Menyertai ${name}!`);
  };

  const handleAddFriend = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      showToast('Masukkan ID kawan yang sah.');
      return;
    }
    if (state.friends.some((f) => f.friendCode === clean)) {
      showToast('Rakan ini sudah ada dalam senarai.');
      return;
    }
    setState((prev) => ({
      ...prev,
      friends: [
        {
          id: `fr-${Date.now()}`,
          friendCode: clean,
          name: `Pemain ${clean.slice(-3)}`,
          clubName: 'Hero United',
          avatar: '',
          online: true,
          status: 'accepted',
          ovr: 80,
          lastSeen: 'Baru ditambah',
        },
        ...prev.friends,
      ],
    }));
    soundEngine.playCoin();
    showToast(`Rakan ${clean} berjaya ditambah!`);
  };

  const handleAcceptFriend = (friendId: string) => {
    setState((prev) => ({
      ...prev,
      friends: prev.friends.map((f) =>
        f.id === friendId ? { ...f, status: 'accepted', lastSeen: 'Sedang online' } : f
      ),
    }));
    soundEngine.playCoin();
    showToast('Permintaan persahabatan diterima!');
  };

  const handleSendQuickChat = (friendId: string, text: string) => {
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setState((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        { id: `m-${Date.now()}`, friendId, sender: 'me', text, timestamp: ts },
      ],
    }));
    soundEngine.playClick();
  };

  const handleClaimMission = (missionId: string) => {
    const m = state.missions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return;
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, coins: prev.profile.coins + m.rewardCoins },
      missions: prev.missions.map((x) => (x.id === missionId ? { ...x, claimed: true } : x)),
    }));
    soundEngine.playCoin();
    showToast(`+${m.rewardCoins.toLocaleString()} Coin ditebus!`);
  };

  const handleClaimDaily = () => {
    const res = claimDailyLoginReward(state);
    if (!res.coins) {
      showToast('Hadiah harian sudah ditebus hari ini.');
      return;
    }
    setState(res.state);
    soundEngine.playPackFanfare();
    if (res.pack) {
      handleBuyPack({ ...res.pack, price: 0 });
    } else {
      showToast(`Hadiah Log Masuk Harian: +${res.coins.toLocaleString()} Coin!`);
    }
  };

  const handleUpdateNames = (displayName: string, clubName: string) => {
    const res = updateProfileNames(state, displayName, clubName);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    soundEngine.playCoin();
    showToast('Profil berjaya dikemaskini!');
  };

  const hasClaimableMission = state.missions.some((m) => !m.claimed && m.progress >= m.target);
  const dailyAvailable = state.profile.lastLoginDate !== new Date().toISOString().slice(0, 10);

  return (
    <div className="app-shell">
      <TopBar
        profile={state.profile}
        showInstallButton={!isStandalone}
        onInstallApp={handleInstallApp}
        onOpenProfile={() => setActiveTab('missions')}
        onOpenStore={() => setActiveTab('store')}
        onToggleSound={handleToggleSound}
      />

      <main className="app-main">
        {activeTab === 'home' && (
          <HomeView
            profile={state.profile}
            career={state.career}
            selectedTeam={selectedTeam}
            selectedStadium={selectedStadium}
            onSelectTeam={(id) => setState((prev) => ({ ...prev, profile: { ...prev.profile, selectedTeamId: id } }))}
            onSelectStadium={(id) => setState((prev) => ({ ...prev, profile: { ...prev.profile, selectedStadiumId: id } }))}
            onLaunchMatch={handleLaunchMatch}
            onNavigate={(tab) => {
              soundEngine.playClick();
              setActiveTab(tab);
            }}
          />
        )}

        {activeTab === 'squad' && (
          <SquadView
            players={state.players}
            squad={state.squad}
            clubName={state.profile.clubName}
            onChangeFormation={(f: FormationId) => setState((prev) => updateFormation(prev, f))}
            onChangeTactics={(t: TacticsId) => setState((prev) => updateTactics(prev, t))}
            onAssignSlot={handleAssignSlot}
            onSetCaptain={(pid) => {
              setState((prev) => ({ ...prev, squad: { ...prev.squad, captainId: pid } }));
              showToast('Kapten pasukan baharu dilantik!');
            }}
          />
        )}

        {activeTab === 'players' && (
          <PlayersView
            players={state.players}
            coins={state.profile.coins}
            onTrainStat={handleTrainStat}
            onSellPlayer={handleSellPlayer}
          />
        )}

        {activeTab === 'store' && (
          <StoreView
            profile={state.profile}
            players={state.players}
            marketListings={state.marketListings}
            gear={state.gear}
            onBuyPack={handleBuyPack}
            onBuyPlayer={handleBuyPlayer}
            onBuyOrEquipGear={handleBuyOrEquipGear}
          />
        )}

        {activeTab === 'league' && (
          <LeagueCupView
            profile={state.profile}
            leagues={state.leagues}
            activeTournament={state.activeTournament}
            onCreateLeague={handleCreateLeague}
            onStartTournament={handleStartTournament}
            onLaunchMatch={handleLaunchMatch}
            onToast={showToast}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsView
            profile={state.profile}
            friends={state.friends}
            messages={state.messages}
            onAddFriend={handleAddFriend}
            onAcceptFriend={handleAcceptFriend}
            onSendQuickChat={handleSendQuickChat}
            onLaunchMatch={handleLaunchMatch}
            onToast={showToast}
          />
        )}

        {activeTab === 'missions' && (
          <MissionsView
            profile={state.profile}
            missions={state.missions}
            trophies={state.trophies}
            onClaimMission={handleClaimMission}
            onClaimDaily={handleClaimDaily}
            onUpdateProfileNames={handleUpdateNames}
            onToggleTouchControls={() =>
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, showTouchControls: !prev.profile.showTouchControls },
              }))
            }
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <div className="bottom-nav-inner">
          {(
            [
              ['home', 'UTAMA', Home, false],
              ['squad', 'SKUAD', Shield, false],
              ['players', 'PEMAIN', Users, false],
              ['store', 'KEDAI', ShoppingBag, false],
              ['league', 'LIGA', Trophy, false],
              ['friends', 'KAWAN', MessageCircle, false],
              ['missions', 'MISI', Gift, hasClaimableMission || dailyAvailable],
            ] as const
          ).map(([id, label, Icon, badge]) => (
            <button
              key={id}
              id={`nav-${id}`}
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setActiveTab(id);
              }}
              type="button"
            >
              {badge && <span className="nav-badge" />}
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Live 3D Match Fullscreen View */}
      {activeMatch && (
        <MatchView
          config={activeMatch}
          homeTeam={createTeamById(activeMatch.homeTeamId)}
          awayTeam={createTeamById(activeMatch.awayTeamId)}
          stadium={createStadiumById(activeMatch.stadiumId)}
          squadPlayers={getSquadPlayersForMatch()}
          equippedJersey={equippedJersey}
          equippedBoots={equippedBoots}
          soundEnabled={state.profile.soundEnabled}
          defaultShowTouch={state.profile.showTouchControls}
          onToggleSound={handleToggleSound}
          onMatchEnd={handleMatchEnd}
          onExit={() => setActiveMatch(null)}
        />
      )}

      {/* Match Result Summary Modal */}
      {matchResult && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.1em', color: matchResult.won ? '#86efac' : '#fde047', textTransform: 'uppercase' }}>
              {matchResult.mode === 'penalty'
                ? 'TAMAT CABARAN PENALTI'
                : matchResult.won
                ? '🎉 KEMENANGAN!'
                : matchResult.drawn
                ? 'PERLAWANAN SERI'
                : 'TAMAT PERLAWANAN'}
            </div>
            <h2 className="display-title" style={{ fontSize: '2.8rem', margin: '6px 0' }}>
              {matchResult.mode === 'penalty'
                ? `${matchResult.penaltyScore ?? 0} / 5 GOL`
                : `${matchResult.homeGoals} - ${matchResult.awayGoals}`}
            </h2>
            <p style={{ margin: '0 0 16px', color: '#9eb5aa', fontSize: '0.88rem' }}>
              {matchResult.homeTeamName} vs {matchResult.awayTeamName}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 18 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(245,184,46,0.12)', border: '1px solid rgba(245,184,46,0.35)' }}>
                <Coins size={18} color="#fde047" />
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: '#fde047' }}>
                  +{matchResult.coinsEarned.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#9eb5aa' }}>COIN DIPEROLEH</div>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)' }}>
                <Sparkles size={18} color="#86efac" />
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: '#86efac' }}>
                  +{matchResult.expEarned}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#9eb5aa' }}>EXP SKUAD</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => handleLaunchMatch(matchResult.config)}
                type="button"
              >
                <RotateCcw size={15} /> MAIN LAGI
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => setMatchResult(null)}
                type="button"
              >
                TERUSKAN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pack Reveal Modal */}
      {revealedPlayer && (
        <PackRevealModal
          player={revealedPlayer.player}
          title={revealedPlayer.title}
          onClose={() => setRevealedPlayer(null)}
        />
      )}

      {/* Mobile Install Guide Modal */}
      {showInstallGuide && (
        <div className="modal-backdrop" onClick={() => setShowInstallGuide(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <img src="./images/icon-192.png" alt="TZ Hero 3D" style={{ width: 52, height: 52, borderRadius: 12, border: '2px solid #f5b82e' }} />
              <div>
                <h2 className="display-title" style={{ fontSize: '1.7rem' }}>INSTALL KE TELEFON</h2>
                <div style={{ fontSize: '0.78rem', color: '#86efac' }}>
                  <Smartphone size={12} style={{ verticalAlign: 'middle' }} /> Android &amp; iPhone (Full Screen)
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.84rem', color: '#cfe0d8', marginBottom: 16 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
                <b style={{ color: '#86efac' }}>ANDROID (Google Chrome):</b>
                <br />
                1. Tekan menu <b>⋮</b> (tiga titik) di penjuru atas kanan.
                <br />
                2. Pilih <b>“Install app”</b> atau <b>“Add to Home screen”</b>.
                <br />
                3. Tekan <b>Install</b> — ikon <b>TZ Hero 3D</b> akan muncul di skrin telefon!
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(245,184,46,0.1)', border: '1px solid rgba(245,184,46,0.3)' }}>
                <b style={{ color: '#fde047' }}>iPHONE / iPAD (Safari):</b>
                <br />
                1. Tekan butang <b>Share (□↑)</b> di bahagian bawah Safari.
                <br />
                2. Skrol dan pilih <b>“Add to Home Screen”</b>.
                <br />
                3. Tekan <b>Add</b> — game boleh terus dibuka seperti aplikasi biasa!
              </div>
            </div>
            <button className="btn-primary" style={{ width: '100%' }} onClick={() => setShowInstallGuide(false)} type="button">
              FAHAM, TUTUP
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
