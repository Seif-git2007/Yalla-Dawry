import { TournamentFormat, TournamentStatus } from '../domain/enums';
import { StandingRow, TournamentEntity, TournamentMatch, TournamentTeam } from '../domain/types';
import { ITournamentFormatStrategy, ScheduleSlotInput } from './ITournamentFormatStrategy';

export class KnockoutStrategy implements ITournamentFormatStrategy {
  readonly format = TournamentFormat.KNOCKOUT;
  readonly label = 'Knockout';
  readonly summary = 'Single-elimination bracket. Win to advance; lose and you are out.';
  readonly supportedTeamCounts = [4, 8, 16];

  calculateRequiredMatchCount(teamCount: number): number {
    return Math.max(0, teamCount - 1);
  }

  validateTeamCount(teamCount: number): { valid: boolean; reason?: string } {
    if (!this.supportedTeamCounts.includes(teamCount)) {
      return {
        valid: false,
        reason: 'Knockout format requires 4, 8, or 16 teams for a balanced bracket.',
      };
    }
    return { valid: true };
  }

  private getRoundLabel(totalRounds: number, round: number, matchInRound: number): string {
    const remaining = totalRounds - round;
    if (remaining === 0) return 'Final';
    if (remaining === 1) return `Semifinal ${matchInRound}`;
    if (remaining === 2) return `Quarterfinal ${matchInRound}`;
    return `Round of ${Math.pow(2, remaining + 1)} #${matchInRound}`;
  }

  generateMatches(
    tournamentId: string,
    teams: TournamentTeam[],
    scheduleSlots: ScheduleSlotInput[]
  ): TournamentMatch[] {
    const totalTeams = teams.length;
    const totalRounds = Math.log2(totalTeams);
    const rounds: TournamentMatch[][] = [];
    let slotIdx = 0;

    // Create empty round shells from Round 1 -> Final
    for (let r = 1; r <= totalRounds; r++) {
      const matchesInRound = totalTeams / Math.pow(2, r);
      const roundMatches: TournamentMatch[] = [];
      for (let i = 0; i < matchesInRound; i++) {
        const slot = scheduleSlots[slotIdx] ?? {
          date: '2026-12-28',
          startTime: '20:00',
          durationMinutes: 60,
          location: 'Main Tournament Pitch',
        };
        const id = `${tournamentId}-r${r}-m${i + 1}`;
        const teamA = r === 1 ? teams[i * 2] : undefined;
        const teamB = r === 1 ? teams[i * 2 + 1] : undefined;

        roundMatches.push({
          id,
          tournamentId,
          round: r,
          roundLabel: this.getRoundLabel(totalRounds, r, i + 1),
          matchOrder: slotIdx + 1,
          teamAId: teamA ? teamA.id : null,
          teamBId: teamB ? teamB.id : null,
          teamAName: teamA ? teamA.name : `Winner of R${r - 1} #${i * 2 + 1}`,
          teamBName: teamB ? teamB.name : `Winner of R${r - 1} #${i * 2 + 2}`,
          date: slot.date,
          startTime: slot.startTime,
          durationMinutes: slot.durationMinutes,
          location: slot.location,
          status: 'SCHEDULED',
          nextMatchId: null,
          nextMatchSlot: null,
        });
        slotIdx++;
      }
      rounds.push(roundMatches);
    }

    // Wire progression pointers between consecutive rounds
    for (let r = 0; r < rounds.length - 1; r++) {
      const current = rounds[r];
      const next = rounds[r + 1];
      for (let i = 0; i < current.length; i++) {
        const parentMatch = next[Math.floor(i / 2)];
        current[i].nextMatchId = parentMatch.id;
        current[i].nextMatchSlot = i % 2 === 0 ? 'A' : 'B';
      }
    }

    return rounds.flat();
  }

  onMatchCompleted(
    tournament: TournamentEntity,
    completedMatch: TournamentMatch
  ): TournamentEntity {
    const scoreA = completedMatch.scoreA ?? 0;
    const scoreB = completedMatch.scoreB ?? 0;
    const winnerIsA = scoreA >= scoreB;
    const winnerId = winnerIsA ? completedMatch.teamAId : completedMatch.teamBId;
    const winnerName = winnerIsA ? completedMatch.teamAName : completedMatch.teamBName;
    const loserId = winnerIsA ? completedMatch.teamBId : completedMatch.teamAId;
    const loserName = winnerIsA ? completedMatch.teamBName : completedMatch.teamAName;

    completedMatch.winnerTeamId = winnerId;

    if (completedMatch.nextMatchId && winnerId) {
      const nextMatch = tournament.matches.find((m) => m.id === completedMatch.nextMatchId);
      if (nextMatch) {
        if (completedMatch.nextMatchSlot === 'A') {
          nextMatch.teamAId = winnerId;
          nextMatch.teamAName = winnerName;
        } else {
          nextMatch.teamBId = winnerId;
          nextMatch.teamBName = winnerName;
        }
      }
      tournament.status = TournamentStatus.ONGOING;
    } else if (!completedMatch.nextMatchId && winnerId) {
      // Final completed
      tournament.status = TournamentStatus.COMPLETED;
      tournament.winnerTeamId = winnerId;
      tournament.winnerTeamName = winnerName;
      tournament.runnerUpTeamId = loserId ?? undefined;
      tournament.runnerUpTeamName = loserName;
    }

    return tournament;
  }

  computeStandings(): StandingRow[] {
    return [];
  }
}
