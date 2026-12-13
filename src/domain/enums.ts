export enum UserRole {
  PLAYER = 'PLAYER',
  ORGANIZER = 'ORGANIZER',
  SPONSOR = 'SPONSOR',
  ADMIN = 'ADMIN',
}

export enum AccountStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export enum PlayerType {
  PLAYER = 'PLAYER',
  GOALKEEPER = 'GOALKEEPER',
}

export enum SkillLevel {
  BEGINNER = 'BEGINNER',
  AMATEUR = 'AMATEUR',
  INTERMEDIATE = 'INTERMEDIATE',
  PROFESSIONAL = 'PROFESSIONAL',
}

export enum MatchStatus {
  OPEN = 'OPEN',
  FULL = 'FULL',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum TournamentFormat {
  KNOCKOUT = 'KNOCKOUT',
  ROUND_ROBIN = 'ROUND_ROBIN',
  LEAGUE = 'LEAGUE',
}

export enum TournamentStatus {
  UPCOMING = 'UPCOMING',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
}

export enum SponsorshipStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export type TeamSize = 5 | 6 | 7 | 8 | 9;

export const SKILL_LEVEL_ORDER: Record<SkillLevel, number> = {
  [SkillLevel.BEGINNER]: 0,
  [SkillLevel.AMATEUR]: 1,
  [SkillLevel.INTERMEDIATE]: 2,
  [SkillLevel.PROFESSIONAL]: 3,
};

export const SKILL_LEVEL_LABEL: Record<SkillLevel, string> = {
  [SkillLevel.BEGINNER]: 'Beginner',
  [SkillLevel.AMATEUR]: 'Amateur',
  [SkillLevel.INTERMEDIATE]: 'Intermediate',
  [SkillLevel.PROFESSIONAL]: 'Professional',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  [UserRole.PLAYER]: 'Player',
  [UserRole.ORGANIZER]: 'Organizer',
  [UserRole.SPONSOR]: 'Sponsor',
  [UserRole.ADMIN]: 'System Admin',
};

export const TOURNAMENT_FORMAT_LABEL: Record<TournamentFormat, string> = {
  [TournamentFormat.KNOCKOUT]: 'Knockout',
  [TournamentFormat.ROUND_ROBIN]: 'Round-robin',
  [TournamentFormat.LEAGUE]: 'League',
};
