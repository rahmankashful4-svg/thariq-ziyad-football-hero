import type {
  CustomLeague,
  FormationId,
  GameSaveState,
  LeagueFixture,
  LeagueTeamRow,
  MatchResultSummary,
  PackItem,
  PlayerCardData,
  PlayerStats,
  TacticsId,
  TournamentBracketMatch,
  TournamentState,
} from '../types/game';
import {
  computeOvr,
  createTeamById,
  DAILY_LOGIN_REWARDS,
  INITIAL_CAREER,
  INITIAL_FRIENDS,
  INITIAL_GEAR,
  INITIAL_MISSIONS,
  INITIAL_PLAYERS,
  INITIAL_TROPHIES,
  PACKS,
  TEAMS,
  tierFromLevel,
} from '../data/catalog';
import { getNameCooldownDays, sanitizeSafeText } from '../data/safety';

const STORAGE_KEY = 'thariq_ziyad_football_hero_save_v1';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function randomCode(prefix: string): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function createDefaultSaveState(): GameSaveState {
  const players = INITIAL_PLAYERS.map((p) => ({ ...p, stats: { ...p.stats } }));
  const activeIds = ['hero-thariq', 'hero-hiraki', 'hero-anas', 'p-hakim-cb', 'p-faris-gk'];
  const marketPlayers: PlayerCardData[] = [
    {
      id: 'mkt-azim-rw',
      name: 'AZIM FIKRI',
      shortName: 'AZIM',
      position: 'RW',
      number: 20,
      country: 'Malaysia',
      countryFlag: '🇲🇾',
      skinColor: '#d29c73',
      hairColor: '#191614',
      hairStyle: 'spiky',
      level: 10,
      exp: 0,
      expToNext: 800,
      ovr: 80,
      tier: 'GOLD',
      baseRarity: 'GOLD',
      stats: { speed: 87, shooting: 78, strength: 72, finishing: 79, dribbling: 85, defending: 60, stamina: 82 },
      price: 2900,
      owned: false,
      isListedOnMarket: true,
      listingPrice: 2900,
    },
    {
      id: 'mkt-soren-cm',
      name: 'SOREN KRIST',
      shortName: 'SOREN',
      position: 'CM',
      number: 18,
      country: 'England',
      countryFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
      skinColor: '#e5bda1',
      hairColor: '#4f3a29',
      hairStyle: 'slick',
      level: 15,
      exp: 0,
      expToNext: 1100,
      ovr: 87,
      tier: 'ELITE',
      baseRarity: 'ELITE',
      stats: { speed: 85, shooting: 86, strength: 83, finishing: 82, dribbling: 88, defending: 81, stamina: 91 },
      price: 5400,
      owned: false,
      isListedOnMarket: true,
      listingPrice: 5400,
    },
    {
      id: 'mkt-diego-st',
      name: 'DIEGO VARGAS',
      shortName: 'VARGAS',
      position: 'ST',
      number: 19,
      country: 'Argentina',
      countryFlag: '🇦🇷',
      skinColor: '#d5a17b',
      hairColor: '#211812',
      hairStyle: 'bangs',
      level: 19,
      exp: 0,
      expToNext: 1300,
      ovr: 92,
      tier: 'LEGEND',
      baseRarity: 'LEGEND',
      stats: { speed: 93, shooting: 94, strength: 85, finishing: 95, dribbling: 92, defending: 66, stamina: 89 },
      price: 10800,
      owned: false,
      isListedOnMarket: true,
      listingPrice: 10800,
    },
  ];

  return {
    profile: {
      playerCode: 'TZ-2026',
      displayName: 'Thariq Ziyad',
      clubName: 'Harimau Hero FC',
      lastNameChangeAt: null,
      avatar: './images/thariq.jpg',
      level: 5,
      exp: 240,
      rankPoints: 1250,
      coins: 12000, // Generous starting coins so user can immediately explore Store, Packs & Rank Up!
      wins: 0,
      draws: 0,
      losses: 0,
      goalsScored: 0,
      cleanSheets: 0,
      matchesPlayed: 0,
      penaltiesHighScore: 0,
      winStreak: 0,
      dailyLoginDay: 1,
      lastLoginDate: null,
      selectedTeamId: 'mas',
      selectedStadiumId: 'bukit-hero',
      equippedJerseyId: 'kit-hero-gold',
      equippedBootsId: 'boot-classic',
      soundEnabled: true,
      showTouchControls: false,
    },
    players,
    gear: INITIAL_GEAR.map((g) => ({ ...g })),
    squad: {
      formation: '4-3-3',
      tactics: 'attacking',
      captainId: 'hero-thariq',
      activeIds,
      benchIds: ['p-danial-lw', 'p-aiman-cm'],
      slotAssignments: {
        0: 'hero-thariq',
        1: 'hero-hiraki',
        2: 'p-danial-lw',
        3: 'hero-anas',
        4: 'p-hakim-cb',
        5: 'p-faris-gk',
      },
    },
    career: INITIAL_CAREER.map((c) => ({ ...c })),
    missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
    friends: INITIAL_FRIENDS.map((f) => ({ ...f })),
    messages: [
      {
        id: 'msg-1',
        friendId: 'fr-hiraki',
        sender: 'them',
        text: 'Jom main perlawanan sekarang! ⚽',
        timestamp: '10:12',
      },
      {
        id: 'msg-2',
        friendId: 'fr-anas',
        sender: 'them',
        text: 'Saya ready di bahagian tengah! 🎯',
        timestamp: '10:14',
      },
    ],
    leagues: [],
    activeTournament: null,
    trophies: INITIAL_TROPHIES.map((t) => ({ ...t })),
    marketListings: marketPlayers,
    lastDailyReset: todayIso(),
    version: 1,
  };
}

export function loadGameState(): GameSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    const parsed = JSON.parse(raw) as GameSaveState;
    if (!parsed?.profile || !parsed?.players) return createDefaultSaveState();
    if (parsed.profile.avatar?.startsWith('/images/')) {
      parsed.profile.avatar = `.${parsed.profile.avatar}`;
    }
    parsed.players = parsed.players.map((p) =>
      p.portrait?.startsWith('/images/') ? { ...p, portrait: `.${p.portrait}` } : p
    );
    parsed.friends = (parsed.friends || []).map((f) =>
      f.avatar?.startsWith('/images/') ? { ...f, avatar: `.${f.avatar}` } : f
    );
    return parsed;
  } catch {
    return createDefaultSaveState();
  }
}

export function saveGameState(state: GameSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildRoundRobinLeague(
  name: string,
  size: 4 | 8 | 16,
  userTeamName: string,
  userFlag: string
): CustomLeague {
  const pool = TEAMS.filter((t) => t.id !== 'mas');
  const chosen = pool.slice(0, Math.max(0, size - 1));
  const standings: LeagueTeamRow[] = [
    {
      teamId: 'USER',
      name: userTeamName,
      flag: userFlag,
      isUser: true,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    },
    ...chosen.map((t) => ({
      teamId: t.id,
      name: t.name,
      flag: t.flag,
      isUser: false,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    })),
  ];

  // Circle method round-robin (single round for snappy gameplay)
  const ids = standings.map((s) => s.teamId);
  const fixtures: LeagueFixture[] = [];
  const rounds = Math.min(ids.length - 1, 7);
  const arr = [...ids];
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < arr.length / 2; i++) {
      const a = arr[i];
      const b = arr[arr.length - 1 - i];
      fixtures.push({
        id: `fix-${r + 1}-${i + 1}`,
        round: r + 1,
        homeId: r % 2 === 0 ? a : b,
        awayId: r % 2 === 0 ? b : a,
        homeGoals: null,
        awayGoals: null,
        played: false,
      });
    }
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop()!);
    arr.splice(0, arr.length, fixed, ...rest);
  }

  return {
    id: `lg-${Date.now()}`,
    name,
    size,
    code: randomCode('LG'),
    standings,
    fixtures,
    currentRound: 1,
    finished: false,
    createdAt: todayIso(),
  };
}

export function sortStandings(rows: LeagueTeamRow[]): LeagueTeamRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });
}

export function applyFixtureResult(
  league: CustomLeague,
  fixtureId: string,
  homeGoals: number,
  awayGoals: number
): CustomLeague {
  const updatedFixtures = league.fixtures.map((f) =>
    f.id === fixtureId ? { ...f, homeGoals, awayGoals, played: true } : f
  );
  const target = updatedFixtures.find((f) => f.id === fixtureId);
  if (!target) return league;

  const updatedRows = league.standings.map((row) => ({ ...row }));
  const h = updatedRows.find((r) => r.teamId === target.homeId);
  const a = updatedRows.find((r) => r.teamId === target.awayId);
  if (h && a) {
    h.played += 1;
    a.played += 1;
    h.gf += homeGoals;
    h.ga += awayGoals;
    a.gf += awayGoals;
    a.ga += homeGoals;
    if (homeGoals > awayGoals) {
      h.won += 1;
      a.lost += 1;
      h.points += 3;
    } else if (awayGoals > homeGoals) {
      a.won += 1;
      h.lost += 1;
      a.points += 3;
    } else {
      h.drawn += 1;
      a.drawn += 1;
      h.points += 1;
      a.points += 1;
    }
  }

  // Also auto-sim other fixtures in the same round so standings stay live
  updatedFixtures.forEach((f) => {
    if (f.round === target.round && !f.played && f.homeId !== 'USER' && f.awayId !== 'USER') {
      const hg = Math.floor(Math.random() * 4);
      const ag = Math.floor(Math.random() * 4);
      f.homeGoals = hg;
      f.awayGoals = ag;
      f.played = true;
      const rh = updatedRows.find((r) => r.teamId === f.homeId);
      const ra = updatedRows.find((r) => r.teamId === f.awayId);
      if (rh && ra) {
        rh.played += 1;
        ra.played += 1;
        rh.gf += hg;
        rh.ga += ag;
        ra.gf += ag;
        ra.ga += hg;
        if (hg > ag) {
          rh.won += 1;
          ra.lost += 1;
          rh.points += 3;
        } else if (ag > hg) {
          ra.won += 1;
          rh.lost += 1;
          ra.points += 3;
        } else {
          rh.drawn += 1;
          ra.drawn += 1;
          rh.points += 1;
          ra.points += 1;
        }
      }
    }
  });

  const sorted = sortStandings(updatedRows);
  const allPlayed = updatedFixtures.every((f) => f.played);
  const maxRound = Math.max(...updatedFixtures.map((f) => f.round));
  const nextRound = Math.min(maxRound, target.round + 1);

  return {
    ...league,
    fixtures: updatedFixtures,
    standings: sorted,
    currentRound: allPlayed ? maxRound : nextRound,
    finished: allPlayed,
    championName: allPlayed ? sorted[0]?.name : undefined,
  };
}

export function createTournament(name: string, trophyIcon: string, prizeCoins: number, userClubName: string, userFlag: string): TournamentState {
  const opps = ['kor', 'jpn', 'bra', 'arg', 'fra', 'eng', 'esp'];
  const pick = (idx: number) => createTeamById(opps[idx % opps.length]);
  const matches: TournamentBracketMatch[] = [
    { id: 't-qf1', round: 'QF', homeName: userClubName, awayName: pick(0).name, homeFlag: userFlag, awayFlag: pick(0).flag, homeIsUser: true, awayIsUser: false, opponentTeamId: pick(0).id, homeGoals: null, awayGoals: null },
    { id: 't-qf2', round: 'QF', homeName: pick(1).name, awayName: pick(2).name, homeFlag: pick(1).flag, awayFlag: pick(2).flag, homeIsUser: false, awayIsUser: false, opponentTeamId: pick(2).id, homeGoals: 1, awayGoals: 2, winner: 'away' },
    { id: 't-qf3', round: 'QF', homeName: pick(3).name, awayName: pick(4).name, homeFlag: pick(3).flag, awayFlag: pick(4).flag, homeIsUser: false, awayIsUser: false, opponentTeamId: pick(3).id, homeGoals: 2, awayGoals: 1, winner: 'home' },
    { id: 't-qf4', round: 'QF', homeName: pick(5).name, awayName: pick(6).name, homeFlag: pick(5).flag, awayFlag: pick(6).flag, homeIsUser: false, awayIsUser: false, opponentTeamId: pick(5).id, homeGoals: 0, awayGoals: 1, winner: 'away' },
  ];
  return {
    id: `tr-${Date.now()}`,
    name,
    trophyIcon,
    prizeCoins,
    matches,
    status: 'active',
  };
}

export function advanceTournament(
  tour: TournamentState,
  matchId: string,
  userGoals: number,
  oppGoals: number,
  userClubName: string,
  userFlag: string
): TournamentState {
  const effectiveUserGoals = userGoals === oppGoals ? userGoals + 1 : userGoals; // Knockout winner
  const userWon = effectiveUserGoals > oppGoals;
  const matches = tour.matches.map((m) =>
    m.id === matchId
      ? {
          ...m,
          homeGoals: m.homeIsUser ? effectiveUserGoals : oppGoals,
          awayGoals: m.awayIsUser ? effectiveUserGoals : oppGoals,
          winner: (m.homeIsUser ? (userWon ? 'home' : 'away') : userWon ? 'away' : 'home') as 'home' | 'away',
        }
      : m
  );

  if (!userWon) {
    return { ...tour, matches, status: 'eliminated' };
  }

  const target = matches.find((m) => m.id === matchId);
  if (!target) return tour;

  if (target.round === 'QF') {
    matches.push({
      id: 't-sf1',
      round: 'SF',
      homeName: userClubName,
      awayName: 'Brazil Samba',
      homeFlag: userFlag,
      awayFlag: '🇧🇷',
      homeIsUser: true,
      awayIsUser: false,
      opponentTeamId: 'bra',
      homeGoals: null,
      awayGoals: null,
    });
    return { ...tour, matches, status: 'active' };
  }

  if (target.round === 'SF') {
    matches.push({
      id: 't-final',
      round: 'FINAL',
      homeName: userClubName,
      awayName: 'Argentina Celeste',
      homeFlag: userFlag,
      awayFlag: '🇦🇷',
      homeIsUser: true,
      awayIsUser: false,
      opponentTeamId: 'arg',
      homeGoals: null,
      awayGoals: null,
    });
    return { ...tour, matches, status: 'active' };
  }

  return { ...tour, matches, status: 'won' };
}

export function generatePackPull(pack: PackItem, existingIds: Set<string>): PlayerCardData {
  // Prefer unowned catalog player in range first
  const candidates = INITIAL_PLAYERS.filter(
    (p) => !existingIds.has(p.id) && p.ovr >= pack.minOvr - 4 && p.ovr <= pack.maxOvr + 2
  );
  if (candidates.length > 0) {
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    return { ...picked, stats: { ...picked.stats }, owned: true };
  }

  // Otherwise generate a fresh exciting fictional player!
  const firstNames = ['AMIR', 'ZAKRI', 'RAFAEL', 'KAI', 'HARITH', 'LUKA', 'ENZO', 'YUTO', 'NOAH', 'SYAFIQ', 'IRFAN', 'TARIQ'];
  const lastNames = ['PUTRA', 'SOLIS', 'TANAKA', 'KHALID', 'MORENO', 'FAHMI', 'COSTA', 'KIM', 'RAZAK', 'SANTOS'];
  const positions: PlayerCardData['position'][] = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CB', 'GK'];
  const countries = [
    { name: 'Malaysia', flag: '🇲🇾' },
    { name: 'Brazil', flag: '🇧🇷' },
    { name: 'Argentina', flag: '🇦🇷' },
    { name: 'Japan', flag: '🇯🇵' },
    { name: 'Spain', flag: '🇪🇸' },
    { name: 'Korea Selatan', flag: '🇰🇷' },
  ];
  const styles: PlayerCardData['hairStyle'][] = ['spiky', 'bangs', 'buzz', 'slick', 'afro'];
  const f = firstNames[Math.floor(Math.random() * firstNames.length)];
  const l = lastNames[Math.floor(Math.random() * lastNames.length)];
  const c = countries[Math.floor(Math.random() * countries.length)];
  const base = Math.floor(pack.minOvr + Math.random() * (pack.maxOvr - pack.minOvr));
  const jitter = () => Math.max(50, Math.min(99, base + Math.floor(Math.random() * 9 - 4)));
  const stats: PlayerStats = {
    speed: jitter(),
    shooting: jitter(),
    strength: jitter(),
    finishing: jitter(),
    dribbling: jitter(),
    defending: jitter(),
    stamina: jitter(),
  };
  const ovr = computeOvr(stats);
  const level = Math.max(1, Math.min(28, Math.round((ovr - 55) * 0.65)));

  return {
    id: `pack-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    name: `${f} ${l}`,
    shortName: f,
    position: positions[Math.floor(Math.random() * positions.length)],
    number: Math.floor(2 + Math.random() * 95),
    country: c.name,
    countryFlag: c.flag,
    skinColor: ['#d9a47c', '#c78c62', '#e4b898', '#8e5c3e'][Math.floor(Math.random() * 4)],
    hairColor: ['#1a1614', '#2c1e16', '#3a2920'][Math.floor(Math.random() * 3)],
    hairStyle: styles[Math.floor(Math.random() * styles.length)],
    level,
    exp: 0,
    expToNext: 600 + level * 60,
    ovr,
    tier: tierFromLevel(level),
    baseRarity: tierFromLevel(level),
    stats,
    price: Math.round(ovr * 65),
    owned: true,
  };
}

export function trainPlayerStat(
  state: GameSaveState,
  playerId: string,
  statKey: keyof PlayerStats,
  costCoins: number
): { state: GameSaveState; error?: string; leveledUp?: boolean } {
  if (state.profile.coins < costCoins) {
    return { state, error: 'Coin tidak mencukupi!' };
  }
  let leveledUp = false;
  const players = state.players.map((p) => {
    if (p.id !== playerId) return p;
    const newVal = Math.min(100, p.stats[statKey] + 2);
    const newStats = { ...p.stats, [statKey]: newVal };
    let exp = p.exp + 380;
    let level = p.level;
    let expToNext = p.expToNext;
    while (exp >= expToNext && level < 30) {
      exp -= expToNext;
      level += 1;
      expToNext = Math.round(expToNext * 1.12);
      leveledUp = true;
    }
    if (level >= 30) {
      exp = expToNext;
    }
    const ovr = Math.min(100, Math.max(computeOvr(newStats), p.ovr + (leveledUp ? 1 : 0)));
    const tier = ovr >= 100 ? 'SUPER ICON' : tierFromLevel(Math.max(level, Math.round((ovr - 58) * 0.72)));
    return { ...p, stats: newStats, exp, level, expToNext, ovr, tier };
  });

  const missions = state.missions.map((m) =>
    m.statKey === 'upgrades' && !m.claimed
      ? { ...m, progress: Math.min(m.target, m.progress + 1) }
      : m
  );

  return {
    state: {
      ...state,
      profile: { ...state.profile, coins: state.profile.coins - costCoins },
      players,
      missions,
    },
    leveledUp,
  };
}

export function applyMatchResult(state: GameSaveState, result: MatchResultSummary): GameSaveState {
  const next: GameSaveState = {
    ...state,
    profile: { ...state.profile },
    players: state.players.map((p) => ({ ...p, stats: { ...p.stats } })),
    career: state.career.map((c) => ({ ...c })),
    missions: state.missions.map((m) => ({ ...m })),
    trophies: [...state.trophies],
    leagues: state.leagues.map((l) => ({ ...l })),
    activeTournament: state.activeTournament ? { ...state.activeTournament } : null,
  };

  next.profile.coins += result.coinsEarned;
  next.profile.matchesPlayed += 1;
  next.profile.goalsScored += result.homeGoals;
  next.profile.exp += result.expEarned;
  while (next.profile.exp >= next.profile.level * 500) {
    next.profile.exp -= next.profile.level * 500;
    next.profile.level += 1;
  }

  if (result.mode === 'penalty') {
    const score = result.penaltyScore ?? 0;
    if (score > next.profile.penaltiesHighScore) {
      next.profile.penaltiesHighScore = score;
    }
    next.missions = next.missions.map((m) => {
      if (m.claimed) return m;
      if (m.statKey === 'penalties' && score >= 3) {
        return { ...m, progress: Math.min(m.target, m.progress + 1) };
      }
      if (m.statKey === 'goals') {
        return { ...m, progress: Math.min(m.target, m.progress + score) };
      }
      return m;
    });
    return next;
  }

  if (result.won) {
    next.profile.wins += 1;
    next.profile.winStreak += 1;
    next.profile.rankPoints += 35;
  } else if (result.drawn) {
    next.profile.draws += 1;
    next.profile.rankPoints += 10;
  } else {
    next.profile.losses += 1;
    next.profile.winStreak = 0;
    next.profile.rankPoints = Math.max(800, next.profile.rankPoints - 15);
  }
  if (result.cleanSheet) next.profile.cleanSheets += 1;

  // Give EXP to active squad players
  const activeSet = new Set(next.squad.activeIds);
  next.players = next.players.map((p) => {
    if (!activeSet.has(p.id)) return p;
    const bonusGoals = result.goalsByScorer[p.id] || 0;
    let exp = p.exp + Math.round(result.expEarned * 0.5) + bonusGoals * 120;
    let level = p.level;
    let expToNext = p.expToNext;
    let ovr = p.ovr;
    while (exp >= expToNext && level < 30) {
      exp -= expToNext;
      level += 1;
      expToNext = Math.round(expToNext * 1.12);
      ovr = Math.min(100, ovr + 1);
      p.stats = {
        speed: Math.min(100, p.stats.speed + 1),
        shooting: Math.min(100, p.stats.shooting + 1),
        strength: Math.min(100, p.stats.strength + 1),
        finishing: Math.min(100, p.stats.finishing + 1),
        dribbling: Math.min(100, p.stats.dribbling + 1),
        defending: Math.min(100, p.stats.defending + 1),
        stamina: Math.min(100, p.stats.stamina + 1),
      };
    }
    const tier = ovr >= 100 ? 'SUPER ICON' : tierFromLevel(Math.max(level, Math.round((ovr - 58) * 0.72)));
    return { ...p, exp, level, expToNext, ovr, tier };
  });

  // Update Career stage if won
  if (result.config.careerStageId && result.won) {
    const idx = next.career.findIndex((c) => c.id === result.config.careerStageId);
    if (idx !== -1) {
      const stage = next.career[idx];
      const wasDone = stage.completed;
      stage.completed = true;
      stage.stars = Math.max(stage.stars, result.homeGoals - result.awayGoals >= 3 ? 3 : result.cleanSheet ? 3 : 2);
      if (!wasDone && stage.trophyName) {
        next.trophies.push({
          id: `tr-car-${stage.id}`,
          name: stage.trophyName,
          category: 'Career Mode',
          dateEarned: todayIso(),
          icon: '🏆',
          color: '#f5b82e',
        });
      }
    }
  }

  // Update League fixture
  if (result.config.leagueFixtureId && next.leagues.length > 0) {
    const lgIdx = next.leagues.findIndex((l) => l.fixtures.some((f) => f.id === result.config.leagueFixtureId));
    if (lgIdx !== -1) {
      const updated = applyFixtureResult(next.leagues[lgIdx], result.config.leagueFixtureId, result.homeGoals, result.awayGoals);
      next.leagues[lgIdx] = updated;
      if (updated.finished && updated.championName === next.profile.clubName) {
        next.trophies.push({
          id: `tr-lg-${updated.id}`,
          name: `Juara ${updated.name}`,
          category: 'Liga Sendiri',
          dateEarned: todayIso(),
          icon: '👑',
          color: '#34d399',
        });
        next.profile.coins += 3000;
        next.missions = next.missions.map((m) =>
          m.statKey === 'tournaments' && !m.claimed ? { ...m, progress: m.target } : m
        );
      }
    }
  }

  // Update Tournament bracket
  if (result.config.tournamentMatchId && next.activeTournament) {
    const userTeam = createTeamById(next.profile.selectedTeamId);
    const updatedTour = advanceTournament(
      next.activeTournament,
      result.config.tournamentMatchId,
      result.homeGoals,
      result.awayGoals,
      next.profile.clubName,
      userTeam.flag
    );
    next.activeTournament = updatedTour;
    if (updatedTour.status === 'won') {
      next.profile.coins += updatedTour.prizeCoins;
      next.trophies.push({
        id: `tr-tour-${updatedTour.id}`,
        name: `Juara ${updatedTour.name}`,
        category: 'Kejohanan',
        dateEarned: todayIso(),
        icon: updatedTour.trophyIcon,
        color: '#f5b82e',
      });
      next.missions = next.missions.map((m) =>
        m.statKey === 'tournaments' && !m.claimed ? { ...m, progress: m.target } : m
      );
    }
  }

  // Update Missions
  next.missions = next.missions.map((m) => {
    if (m.claimed) return m;
    if (m.statKey === 'goals') return { ...m, progress: Math.min(m.target, m.progress + result.homeGoals) };
    if (m.statKey === 'wins' && result.won) return { ...m, progress: Math.min(m.target, m.progress + 1) };
    if (m.statKey === 'cleanSheets' && result.cleanSheet) return { ...m, progress: Math.min(m.target, m.progress + 1) };
    if (m.statKey === 'matches') return { ...m, progress: Math.min(m.target, m.progress + 1) };
    return m;
  });

  return next;
}

export function claimDailyLoginReward(state: GameSaveState): { state: GameSaveState; pack?: PackItem; coins?: number } {
  const today = todayIso();
  if (state.profile.lastLoginDate === today) return { state };
  const day = state.profile.dailyLoginDay;
  const reward = DAILY_LOGIN_REWARDS[(day - 1) % DAILY_LOGIN_REWARDS.length];
  const nextDay = day >= 7 ? 1 : day + 1;
  const pack = reward.packId ? PACKS.find((p) => p.id === reward.packId) : undefined;
  return {
    state: {
      ...state,
      profile: {
        ...state.profile,
        coins: state.profile.coins + reward.coins,
        dailyLoginDay: nextDay,
        lastLoginDate: today,
      },
    },
    coins: reward.coins,
    pack,
  };
}

export function updateProfileNames(
  state: GameSaveState,
  newDisplayName: string,
  newClubName: string
): { state: GameSaveState; error?: string } {
  const cooldown = getNameCooldownDays(state.profile.lastNameChangeAt);
  if (cooldown > 0) {
    return { state, error: `Anda boleh tukar nama lagi dalam ${cooldown} hari.` };
  }
  const dn = sanitizeSafeText(newDisplayName, 20);
  const cn = sanitizeSafeText(newClubName, 24);
  if (dn.blocked || cn.blocked) {
    return { state, error: 'Nama tidak sesuai. Sila guna nama yang sopan.' };
  }
  if (dn.clean.length < 2 || cn.clean.length < 2) {
    return { state, error: 'Nama mesti sekurang-kurangnya 2 huruf.' };
  }
  return {
    state: {
      ...state,
      profile: {
        ...state.profile,
        displayName: dn.clean,
        clubName: cn.clean,
        lastNameChangeAt: Date.now(),
      },
    },
  };
}

export function updateFormation(state: GameSaveState, formation: FormationId): GameSaveState {
  return { ...state, squad: { ...state.squad, formation } };
}

export function updateTactics(state: GameSaveState, tactics: TacticsId): GameSaveState {
  return { ...state, squad: { ...state.squad, tactics } };
}
