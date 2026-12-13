import { TournamentFormat } from '../domain/enums';
import { StandingRow, TournamentEntity, TournamentMatch, TournamentTeam } from '../domain/types';
import { ITournamentFormatStrategy, ScheduleSlotInput } from './ITournamentFormatStrategy';
import { KnockoutStrategy } from './KnockoutStrategy';
import { LeagueStrategy } from './LeagueStrategy';
import { RoundRobinStrategy } from './RoundRobinStrategy';

/**
 * Modular Tournament Format Factory.
 * New tournament formats (e.g., Group Stage + Knockout) can be plugged in via register()
 * without modifying TournamentEngine or TournamentService.
 */
export class TournamentFormatFactory {
  private readonly strategies = new Map<TournamentFormat, ITournamentFormatStrategy>();

  constructor() {
    this.register(new KnockoutStrategy());
    this.register(new RoundRobinStrategy());
    this.register(new LeagueStrategy());
  }

  register(strategy: ITournamentFormatStrategy): void {
    this.strategies.set(strategy.format, strategy);
  }

  getStrategy(format: TournamentFormat): ITournamentFormatStrategy {
    const strategy = this.strategies.get(format);
    if (!strategy) {
      throw new Error(`Unsupported tournament format: ${format}`);
    }
    return strategy;
  }

  listFormats(): Array<{
    format: TournamentFormat;
    label: string;
    summary: string;
    supportedTeamCounts: number[];
  }> {
    return Array.from(this.strategies.values()).map((s) => ({
      format: s.format,
      label: s.label,
      summary: s.summary,
      supportedTeamCounts: s.supportedTeamCounts,
    }));
  }
}

export class TournamentEngine {
  private readonly factory: TournamentFormatFactory;

  constructor(factory = new TournamentFormatFactory()) {
    this.factory = factory;
  }

  getAvailableFormats() {
    return this.factory.listFormats();
  }

  calculateMatchCount(format: TournamentFormat, teamCount: number): number {
    return this.factory.getStrategy(format).calculateRequiredMatchCount(teamCount);
  }

  validateConfiguration(format: TournamentFormat, teamCount: number) {
    return this.factory.getStrategy(format).validateTeamCount(teamCount);
  }

  generateSchedule(
    tournamentId: string,
    format: TournamentFormat,
    teams: TournamentTeam[],
    scheduleSlots: ScheduleSlotInput[]
  ): { matches: TournamentMatch[]; standings: StandingRow[] } {
    const strategy = this.factory.getStrategy(format);
    const check = strategy.validateTeamCount(teams.length);
    if (!check.valid) {
      throw new Error(check.reason ?? 'Invalid team count for selected format.');
    }
    const requiredMatches = strategy.calculateRequiredMatchCount(teams.length);
    if (scheduleSlots.length < requiredMatches) {
      throw new Error(
        `Complete schedule required: ${requiredMatches} match slots needed, only ${scheduleSlots.length} provided.`
      );
    }

    const matches = strategy.generateMatches(tournamentId, teams, scheduleSlots);
    const initialStandings = strategy.computeStandings({
      teams,
      matches,
    } as TournamentEntity);

    return { matches, standings: initialStandings };
  }

  recordMatchOutcome(
    tournament: TournamentEntity,
    matchId: string,
    scoreA: number,
    scoreB: number,
    potm?: { id: string; name: string }
  ): { tournament: TournamentEntity; justCompleted: boolean } {
    const wasCompleted = tournament.status === 'COMPLETED';
    const match = tournament.matches.find((m) => m.id === matchId);
    if (!match) {
      throw new Error('Tournament match not found.');
    }
    if (!match.teamAId || !match.teamBId) {
      throw new Error('Both teams must be determined before recording this match.');
    }

    match.scoreA = scoreA;
    match.scoreB = scoreB;
    match.status = 'COMPLETED';
    if (potm) {
      match.potmPlayerId = potm.id;
      match.potmPlayerName = potm.name;
    }

    const strategy = this.factory.getStrategy(tournament.format);
    const updated = strategy.onMatchCompleted(tournament, match);
    const justCompleted = !wasCompleted && updated.status === 'COMPLETED';

    return { tournament: updated, justCompleted };
  }
}

export const tournamentEngine = new TournamentEngine();
