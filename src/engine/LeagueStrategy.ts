import { TournamentFormat, TournamentStatus } from '../domain/enums';
import { StandingRow, TournamentEntity, TournamentMatch, TournamentTeam } from '../domain/types';
import { ITournamentFormatStrategy, ScheduleSlotInput } from './ITournamentFormatStrategy';
import { RoundRobinStrategy, computeTableStandings } from './RoundRobinStrategy';

export class LeagueStrategy implements ITournamentFormatStrategy {
  readonly format = TournamentFormat.LEAGUE;
  readonly label = 'League';
  readonly summary = 'Full home-and-away double fixture season with live league standings.';
  readonly supportedTeamCounts = [4, 6, 8];

  private readonly singleRoundHelper = new RoundRobinStrategy();

  calculateRequiredMatchCount(teamCount: number): number {
    return teamCount * (teamCount - 1);
  }

  validateTeamCount(teamCount: number): { valid: boolean; reason?: string } {
    if (teamCount < 3 || teamCount > 10) {
      return {
        valid: false,
        reason: 'League format requires between 3 and 10 teams.',
      };
    }
    return { valid: true };
  }

  generateMatches(
    tournamentId: string,
    teams: TournamentTeam[],
    scheduleSlots: ScheduleSlotInput[]
  ): TournamentMatch[] {
    const firstLegCount = this.singleRoundHelper.calculateRequiredMatchCount(teams.length);
    const firstLeg = this.singleRoundHelper.generateMatches(
      `${tournamentId}-leg1`,
      teams,
      scheduleSlots.slice(0, firstLegCount)
    );

    const maxRound = Math.max(...firstLeg.map((m) => m.round), 1);

    const secondLeg: TournamentMatch[] = firstLeg.map((m, idx) => {
      const slot = scheduleSlots[firstLegCount + idx] ?? {
        date: '2027-01-10',
        startTime: '20:00',
        durationMinutes: 60,
        location: m.location,
      };
      return {
        ...m,
        id: `${tournamentId}-leg2-m${idx + 1}`,
        tournamentId,
        round: m.round + maxRound,
        roundLabel: `Matchday ${m.round + maxRound}`,
        matchOrder: firstLegCount + idx + 1,
        teamAId: m.teamBId,
        teamBId: m.teamAId,
        teamAName: m.teamBName,
        teamBName: m.teamAName,
        date: slot.date,
        startTime: slot.startTime,
        durationMinutes: slot.durationMinutes,
        location: slot.location,
        status: 'SCHEDULED',
      };
    });

    const normalizedFirst = firstLeg.map((m, idx) => ({
      ...m,
      id: `${tournamentId}-leg1-m${idx + 1}`,
      tournamentId,
    }));

    return [...normalizedFirst, ...secondLeg];
  }

  onMatchCompleted(
    tournament: TournamentEntity,
    completedMatch: TournamentMatch
  ): TournamentEntity {
    const scoreA = completedMatch.scoreA ?? 0;
    const scoreB = completedMatch.scoreB ?? 0;
    completedMatch.winnerTeamId =
      scoreA > scoreB ? completedMatch.teamAId : scoreB > scoreA ? completedMatch.teamBId : null;

    tournament.standings = this.computeStandings(tournament);

    const allDone = tournament.matches.every((m) => m.status === 'COMPLETED');
    if (allDone && tournament.standings.length >= 2) {
      tournament.status = TournamentStatus.COMPLETED;
      tournament.winnerTeamId = tournament.standings[0].teamId;
      tournament.winnerTeamName = tournament.standings[0].teamName;
      tournament.runnerUpTeamId = tournament.standings[1].teamId;
      tournament.runnerUpTeamName = tournament.standings[1].teamName;
    } else {
      tournament.status = TournamentStatus.ONGOING;
    }

    return tournament;
  }

  computeStandings(tournament: TournamentEntity): StandingRow[] {
    return computeTableStandings(tournament.teams, tournament.matches);
  }
}
