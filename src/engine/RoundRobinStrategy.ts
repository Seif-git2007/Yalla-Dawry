import { TournamentFormat, TournamentStatus } from '../domain/enums';
import { StandingRow, TournamentEntity, TournamentMatch, TournamentTeam } from '../domain/types';
import { ITournamentFormatStrategy, ScheduleSlotInput } from './ITournamentFormatStrategy';

export function computeTableStandings(
  teams: TournamentTeam[],
  matches: TournamentMatch[]
): StandingRow[] {
  const map = new Map<string, StandingRow>();
  for (const team of teams) {
    map.set(team.id, {
      teamId: team.id,
      teamName: team.name,
      shortCode: team.shortCode,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  }

  for (const match of matches) {
    if (match.status !== 'COMPLETED' || !match.teamAId || !match.teamBId) continue;
    const rowA = map.get(match.teamAId);
    const rowB = map.get(match.teamBId);
    if (!rowA || !rowB) continue;

    const scoreA = match.scoreA ?? 0;
    const scoreB = match.scoreB ?? 0;

    rowA.played += 1;
    rowB.played += 1;
    rowA.goalsFor += scoreA;
    rowA.goalsAgainst += scoreB;
    rowB.goalsFor += scoreB;
    rowB.goalsAgainst += scoreA;

    if (scoreA > scoreB) {
      rowA.won += 1;
      rowA.points += 3;
      rowB.lost += 1;
    } else if (scoreB > scoreA) {
      rowB.won += 1;
      rowB.points += 3;
      rowA.lost += 1;
    } else {
      rowA.drawn += 1;
      rowB.drawn += 1;
      rowA.points += 1;
      rowB.points += 1;
    }

    rowA.goalDifference = rowA.goalsFor - rowA.goalsAgainst;
    rowB.goalDifference = rowB.goalsFor - rowB.goalsAgainst;
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.teamName.localeCompare(b.teamName);
  });
}

export class RoundRobinStrategy implements ITournamentFormatStrategy {
  readonly format = TournamentFormat.ROUND_ROBIN;
  readonly label = 'Round-Robin';
  readonly summary = 'Every team faces every other team once. Table points decide the champion.';
  readonly supportedTeamCounts = [4, 6, 8];

  calculateRequiredMatchCount(teamCount: number): number {
    return (teamCount * (teamCount - 1)) / 2;
  }

  validateTeamCount(teamCount: number): { valid: boolean; reason?: string } {
    if (teamCount < 3 || teamCount > 12) {
      return {
        valid: false,
        reason: 'Round-Robin requires between 3 and 12 teams.',
      };
    }
    return { valid: true };
  }

  generateMatches(
    tournamentId: string,
    teams: TournamentTeam[],
    scheduleSlots: ScheduleSlotInput[]
  ): TournamentMatch[] {
    // Standard Circle Method scheduling
    const list: (TournamentTeam | null)[] = [...teams];
    if (list.length % 2 !== 0) list.push(null); // Bye placeholder

    const n = list.length;
    const totalRounds = n - 1;
    const half = n / 2;
    const matches: TournamentMatch[] = [];
    let slotIdx = 0;

    for (let r = 0; r < totalRounds; r++) {
      for (let i = 0; i < half; i++) {
        const home = list[i];
        const away = list[n - 1 - i];
        if (!home || !away) continue;

        const slot = scheduleSlots[slotIdx] ?? {
          date: '2026-12-28',
          startTime: '19:00',
          durationMinutes: 50,
          location: 'Main Tournament Pitch',
        };

        matches.push({
          id: `${tournamentId}-rr-m${slotIdx + 1}`,
          tournamentId,
          round: r + 1,
          roundLabel: `Matchday ${r + 1}`,
          matchOrder: slotIdx + 1,
          teamAId: home.id,
          teamBId: away.id,
          teamAName: home.name,
          teamBName: away.name,
          date: slot.date,
          startTime: slot.startTime,
          durationMinutes: slot.durationMinutes,
          location: slot.location,
          status: 'SCHEDULED',
        });
        slotIdx++;
      }

      // Rotate all except index 0
      const last = list.pop()!;
      list.splice(1, 0, last);
    }

    return matches;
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
