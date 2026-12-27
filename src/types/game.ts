export type Position = 'ST' | 'LW' | 'RW' | 'CAM' | 'CM' | 'CDM' | 'LB' | 'CB' | 'RB' | 'GK';

export type PlayerTier =
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'ELITE'
  | 'LEGEND'
  | 'ICON'
  | 'SUPER ICON';

export type HairStyle = 'spiky' | 'bangs' | 'fringe_glasses' | 'buzz' | 'afro' | 'slick';

export interface PlayerStats {
  speed: number;
  shooting: number;
  strength: number;
  finishing: number;
  dribbling: number;
  defending: number;
  stamina: number;
}

export interface PlayerCardData {
  id: string;
  name: string;
  shortName: string;
  position: Position;
  number: number;
  country: string;
  countryFlag: string;
  portrait?: string; // /images/thariq.jpg etc.
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  hasGlasses?: boolean;
  isHero?: boolean;
  level: number; // 1–30
  exp: number;
  expToNext: number;
  ovr: number; // computed 40–100
  tier: PlayerTier;
  stats: PlayerStats;
  price: number;
  owned: boolean;
  baseRarity: PlayerTier;
  isListedOnMarket?: boolean;
  listingPrice?: number;
}

export interface TeamData {
  id: string;
  name: string;
  shortName: string;
  category: 'national' | 'club';
  flag: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shortsColor: string;
  gkColor: string;
  rating: number;
  stadiumId: string;
  description: string;
}

export interface StadiumData {
  id: string;
  name: string;
  location: string;
  timeOfDay: 'night' | 'sunset' | 'day';
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  grassLight: string;
  grassDark: string;
  standColor: string;
  capacity: string;
}

export interface GearItem {
  id: string;
  type: 'jersey' | 'boots';
  name: string;
  color: string;
  secondaryColor?: string;
  accentColor?: string;
  price: number;
  owned: boolean;
  description: string;
}

export interface PackItem {
  id: string;
  name: string;
  tierLabel: string;
  price: number;
  minOvr: number;
  maxOvr: number;
  guaranteedTier: PlayerTier;
  accent: string;
  description: string;
  cardCount: number;
}

export type FormationId = '4-3-3' | '4-4-2' | '3-5-2';
export type TacticsId = 'attacking' | 'balanced' | 'defending';

export interface SquadConfig {
  formation: FormationId;
  tactics: TacticsId;
  captainId: string;
  activeIds: string[]; // 5 starters used directly in 5v5 3D pitch (+ extra subs)
  benchIds: string[];
  slotAssignments: Record<number, string>; // slot index -> playerId
}

export interface CareerStage {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  opponentTeamId: string;
  opponentStrength: number; // 0.5 – 1.0
  rewardCoins: number;
  rewardExp: number;
  trophyName?: string;
  completed: boolean;
  stars: number;
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  category: 'daily' | 'weekly' | 'achievement';
  target: number;
  progress: number;
  rewardCoins: number;
  rewardPackId?: string;
  rewardPlayerId?: string;
  claimed: boolean;
  statKey: 'goals' | 'wins' | 'cleanSheets' | 'matches' | 'penalties' | 'upgrades' | 'tournaments';
}

export interface FriendItem {
  id: string;
  friendCode: string;
  name: string;
  clubName: string;
  avatar: string;
  online: boolean;
  status: 'accepted' | 'pending_in' | 'pending_out';
  ovr: number;
  lastSeen: string;
}

export interface ChatMessage {
  id: string;
  friendId: string;
  sender: 'me' | 'them';
  text: string;
  timestamp: string;
}

export interface LeagueTeamRow {
  teamId: string;
  name: string;
  flag: string;
  isUser: boolean;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface LeagueFixture {
  id: string;
  round: number;
  homeId: string;
  awayId: string;
  homeGoals: number | null;
  awayGoals: number | null;
  played: boolean;
}

export interface CustomLeague {
  id: string;
  name: string;
  size: 4 | 8 | 16;
  code: string;
  standings: LeagueTeamRow[];
  fixtures: LeagueFixture[];
  currentRound: number;
  finished: boolean;
  championName?: string;
  createdAt: string;
}

export interface TournamentBracketMatch {
  id: string;
  round: 'QF' | 'SF' | 'FINAL';
  homeName: string;
  awayName: string;
  homeFlag: string;
  awayFlag: string;
  homeIsUser: boolean;
  awayIsUser: boolean;
  opponentTeamId?: string;
  homeGoals: number | null;
  awayGoals: number | null;
  winner?: 'home' | 'away';
}

export interface TournamentState {
  id: string;
  name: string;
  trophyIcon: string;
  prizeCoins: number;
  matches: TournamentBracketMatch[];
  status: 'active' | 'won' | 'eliminated';
}

export interface TrophyRecord {
  id: string;
  name: string;
  category: string;
  dateEarned: string;
  icon: string;
  color: string;
}

export interface UserProfile {
  playerCode: string; // Permanent ID
  displayName: string; // Editable every 7 days
  clubName: string; // Editable every 7 days
  lastNameChangeAt: number | null;
  avatar: string;
  level: number;
  exp: number;
  rankPoints: number;
  coins: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  cleanSheets: number;
  matchesPlayed: number;
  penaltiesHighScore: number;
  winStreak: number;
  dailyLoginDay: number; // 1–7
  lastLoginDate: string | null;
  selectedTeamId: string;
  selectedStadiumId: string;
  equippedJerseyId: string;
  equippedBootsId: string;
  soundEnabled: boolean;
  showTouchControls: boolean;
}

export type GameMode =
  | 'quick_5v5'
  | 'duel_1v1'
  | 'career'
  | 'penalty'
  | 'training'
  | 'multiplayer_local'
  | 'tournament'
  | 'league';

export interface MatchLaunchConfig {
  mode: GameMode;
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: string;
  durationSeconds: number;
  difficulty: number; // 0.45 – 1.0
  playerCount: 1 | 2 | 3 | 4;
  p2Human?: boolean;
  roomCode?: string;
  careerStageId?: string;
  leagueFixtureId?: string;
  tournamentMatchId?: string;
  friendlyFriendName?: string;
}

export interface MatchResultSummary {
  mode: GameMode;
  homeGoals: number;
  awayGoals: number;
  homeTeamName: string;
  awayTeamName: string;
  penaltyScore?: number;
  cleanSheet: boolean;
  won: boolean;
  drawn: boolean;
  coinsEarned: number;
  expEarned: number;
  goalsByScorer: Record<string, number>;
  newTrophy?: string;
  config: MatchLaunchConfig;
}

export type ActiveTab =
  | 'home'
  | 'squad'
  | 'players'
  | 'store'
  | 'league'
  | 'friends'
  | 'missions';

export interface GameSaveState {
  profile: UserProfile;
  players: PlayerCardData[];
  gear: GearItem[];
  squad: SquadConfig;
  career: CareerStage[];
  missions: MissionItem[];
  friends: FriendItem[];
  messages: ChatMessage[];
  leagues: CustomLeague[];
  activeTournament: TournamentState | null;
  trophies: TrophyRecord[];
  marketListings: PlayerCardData[];
  lastDailyReset: string;
  version: number;
}
