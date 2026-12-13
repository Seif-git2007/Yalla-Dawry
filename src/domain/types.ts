import {
  AccountStatus,
  MatchStatus,
  PlayerType,
  SkillLevel,
  SponsorshipStatus,
  TeamSize,
  TournamentFormat,
  TournamentStatus,
  UserRole,
} from './enums';

export interface PlayerStatBucket {
  matchesPlayed: number;
  goals: number;
  assists: number;
  wins: number;
  draws: number;
  losses: number;
  winLossRatio: number;
  winPercentage: number;
  saves: number;
  goalsConceded: number;
}

export interface PlayerProfile {
  kitNumber: number;
  age: number;
  playerType: PlayerType;
  skillLevel: SkillLevel;
  overallRank: number;
  potmAwards: number;
  city: string;
  preferredFoot: 'Right' | 'Left' | 'Both';
  monthlyStats: PlayerStatBucket;
  allTimeStats: PlayerStatBucket;
}

export interface OrganizerProfile {
  organizationName: string;
  city: string;
  successfulMatchesCount: number;
  successfulTournamentsCount: number;
}

export interface SponsorProfile {
  companyName: string;
  industry: string;
  website: string;
  description: string;
  tournamentsSponsoredCount: number;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole; // Strictly single-role account
  status: AccountStatus;
  createdAt: string;
  verifiedAt?: string;
  rejectionReason?: string;
  playerProfile?: PlayerProfile;
  organizerProfile?: OrganizerProfile;
  sponsorProfile?: SponsorProfile;
}

export interface MatchRegistration {
  playerId: string;
  playerName: string;
  kitNumber: number;
  position: PlayerType; // PLAYER or GOALKEEPER
  team: 'A' | 'B';
  registeredAt: string;
}

export interface MatchEventRecord {
  id: string;
  type: 'GOAL' | 'ASSIST' | 'SAVE' | 'CONCEDED';
  minute: number;
  team: 'A' | 'B';
  playerId: string;
  playerName: string;
  assistPlayerId?: string;
  assistPlayerName?: string;
}

export interface MatchResultSummary {
  scoreA: number;
  scoreB: number;
  source: 'AI_CAMERA' | 'MANUAL';
  cameraSystemId?: string;
  potmPlayerId?: string;
  potmPlayerName?: string;
  events: MatchEventRecord[];
  recordedAt: string;
}

export interface MatchEntity {
  id: string;
  title: string;
  organizerId: string;
  organizerName: string;
  teamSize: TeamSize; // 5..9
  totalSpots: number; // teamSize * 2
  requiredGoalkeepers: number; // Always 2
  requiredOutfield: number; // teamSize * 2 - 2
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  location: string;
  area: string;
  regulations: string;
  description: string;
  isAiRecorded: boolean;
  status: MatchStatus;
  registrations: MatchRegistration[];
  result?: MatchResultSummary;
  createdAt: string;
}

export interface SponsorshipRequest {
  id: string;
  sponsorId: string;
  sponsorName: string;
  companyName: string;
  organizerId: string;
  organizerName: string;
  proposedTitle: string;
  prizeAmount: number;
  currency: string;
  notes: string;
  status: SponsorshipStatus;
  createdAt: string;
  respondedAt?: string;
  linkedTournamentId?: string;
}

export interface TournamentTeam {
  id: string;
  name: string;
  shortCode: string;
  playerIds: string[];
  goalkeeperIds: string[];
}

export interface TournamentMatch {
  id: string;
  tournamentId: string;
  round: number;
  roundLabel: string;
  matchOrder: number;
  teamAId: string | null;
  teamBId: string | null;
  teamAName: string;
  teamBName: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  location: string;
  status: 'SCHEDULED' | 'COMPLETED';
  scoreA?: number;
  scoreB?: number;
  winnerTeamId?: string | null;
  nextMatchId?: string | null;
  nextMatchSlot?: 'A' | 'B' | null;
  potmPlayerId?: string;
  potmPlayerName?: string;
  events?: MatchEventRecord[];
}

export interface StandingRow {
  teamId: string;
  teamName: string;
  shortCode: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface TournamentEntity {
  id: string;
  name: string;
  description: string;
  format: TournamentFormat;
  requiredSkillLevel: SkillLevel; // Always INTERMEDIATE or PROFESSIONAL
  maxTeams: number;
  playersPerTeam: number;
  registrationRequirements: string;
  startDate: string;
  endDate: string;
  prizeAmount: number;
  currency: string;
  sponsorId: string;
  sponsorName: string;
  organizerId: string;
  organizerName: string;
  sponsorshipRequestId: string;
  rules: string;
  isAiRecorded: true; // All tournaments must be recorded by AI camera
  status: TournamentStatus;
  teams: TournamentTeam[];
  matches: TournamentMatch[];
  standings: StandingRow[];
  winnerTeamId?: string;
  winnerTeamName?: string;
  runnerUpTeamId?: string;
  runnerUpTeamName?: string;
  createdAt: string;
}

export interface AICameraIncomingEvent {
  type: 'GOAL' | 'SAVE';
  minute: number;
  team: 'A' | 'B';
  playerId: string;
  assistPlayerId?: string;
}

export interface AICameraPayload {
  matchId: string;
  tournamentId?: string;
  cameraSystemId: string;
  recordedAt: string;
  events: AICameraIncomingEvent[];
}

export interface PotwVoteState {
  weekLabel: string;
  votesByUserId: Record<string, string>; // voterUserId -> nomineePlayerId
}

export interface NotificationItem {
  id: string;
  userId: string | 'ALL';
  title: string;
  message: string;
  href?: string;
  actionLabel?: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS';
  createdAt: string;
  read: boolean;
}

export interface StoreData {
  users: UserAccount[];
  matches: MatchEntity[];
  sponsorships: SponsorshipRequest[];
  tournaments: TournamentEntity[];
  potw: PotwVoteState;
  notifications: NotificationItem[];
}
