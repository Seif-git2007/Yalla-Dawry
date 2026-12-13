import { TournamentFormat } from '../domain/enums';
import { StandingRow, TournamentEntity, TournamentMatch, TournamentTeam } from '../domain/types';

export interface ScheduleSlotInput {
  date: string;
  startTime: string;
  durationMinutes: number;
  location: string;
}

export interface ITournamentFormatStrategy {
  readonly format: TournamentFormat;
  readonly label: string;
  readonly summary: string;
  readonly supportedTeamCounts: number[];
  calculateRequiredMatchCount(teamCount: number): number;
  validateTeamCount(teamCount: number): { valid: boolean; reason?: string };
  generateMatches(
    tournamentId: string,
    teams: TournamentTeam[],
    scheduleSlots: ScheduleSlotInput[]
  ): TournamentMatch[];
  onMatchCompleted(
    tournament: TournamentEntity,
    completedMatch: TournamentMatch
  ): TournamentEntity;
  computeStandings(tournament: TournamentEntity): StandingRow[];
}
