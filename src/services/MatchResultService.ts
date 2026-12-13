import { AccountDomain } from '../domain/DomainModels';
import { MatchStatus, PlayerType, UserRole } from '../domain/enums';
import {
  AICameraIncomingEvent,
  AICameraPayload,
  MatchEventRecord,
  StoreData,
  UserAccount,
} from '../domain/types';
import { tournamentEngine } from '../engine/TournamentEngine';
import { storeRepository } from '../repositories/JsonFileRepository';
import { playerStatsService } from './PlayerStatsService';

export interface ManualResultInput {
  scoreA: number;
  scoreB: number;
  events: AICameraIncomingEvent[];
}

export class MatchResultService {
  private computePotm(
    store: StoreData,
    participantIds: string[],
    winningTeam: 'A' | 'B' | 'DRAW',
    teamByPlayer: Map<string, 'A' | 'B'>,
    events: MatchEventRecord[],
    scoreA: number,
    scoreB: number
  ): { id: string; name: string } | undefined {
    let bestId: string | undefined;
    let bestScore = -999;

    for (const pid of participantIds) {
      const user = store.users.find((u) => u.id === pid);
      if (!user?.playerProfile) continue;
      const pTeam = teamByPlayer.get(pid);
      const goals = events.filter((e) => e.type === 'GOAL' && e.playerId === pid).length;
      const assists = events.filter((e) => e.type === 'GOAL' && e.assistPlayerId === pid).length;
      const saves = events.filter((e) => e.type === 'SAVE' && e.playerId === pid).length;
      const conceded = pTeam === 'A' ? scoreB : pTeam === 'B' ? scoreA : 0;
      const wonBonus = winningTeam !== 'DRAW' && pTeam === winningTeam ? 2 : 0;

      const perf =
        user.playerProfile.playerType === PlayerType.GOALKEEPER
          ? saves * 2.5 - conceded * 0.75 + wonBonus
          : goals * 4 + assists * 3 + wonBonus;

      if (perf > bestScore) {
        bestScore = perf;
        bestId = pid;
      }
    }

    if (!bestId) return undefined;
    const winner = store.users.find((u) => u.id === bestId);
    return winner ? { id: winner.id, name: winner.fullName } : undefined;
  }

  private applyStatsUpdate(
    store: StoreData,
    participantIds: string[],
    teamByPlayer: Map<string, 'A' | 'B'>,
    scoreA: number,
    scoreB: number,
    events: MatchEventRecord[],
    potmId?: string
  ) {
    const winningTeam: 'A' | 'B' | 'DRAW' =
      scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'DRAW';

    for (const pid of participantIds) {
      const user = store.users.find((u) => u.id === pid);
      if (!user?.playerProfile) continue;
      const pTeam = teamByPlayer.get(pid);
      const goals = events.filter((e) => e.type === 'GOAL' && e.playerId === pid).length;
      const assists = events.filter((e) => e.type === 'GOAL' && e.assistPlayerId === pid).length;
      const saves = events.filter((e) => e.type === 'SAVE' && e.playerId === pid).length;
      const conceded = pTeam === 'A' ? scoreB : pTeam === 'B' ? scoreA : 0;

      const isWin = winningTeam !== 'DRAW' && pTeam === winningTeam;
      const isDraw = winningTeam === 'DRAW';
      const isLoss = winningTeam !== 'DRAW' && pTeam && pTeam !== winningTeam;

      for (const bucket of [user.playerProfile.monthlyStats, user.playerProfile.allTimeStats]) {
        bucket.matchesPlayed += 1;
        bucket.goals += goals;
        bucket.assists += assists;
        if (isWin) bucket.wins += 1;
        if (isDraw) bucket.draws += 1;
        if (isLoss) bucket.losses += 1;
        if (user.playerProfile.playerType === PlayerType.GOALKEEPER) {
          bucket.saves += saves;
          bucket.goalsConceded += conceded;
        }
      }

      if (potmId && pid === potmId) {
        user.playerProfile.potmAwards += 1;
      }
    }

    playerStatsService.recomputeGlobalRankings(store);
  }

  private hydrateEvents(store: StoreData, rawEvents: AICameraIncomingEvent[]): MatchEventRecord[] {
    return rawEvents.map((ev, idx) => {
      const player = store.users.find((u) => u.id === ev.playerId);
      const assister = ev.assistPlayerId
        ? store.users.find((u) => u.id === ev.assistPlayerId)
        : undefined;
      return {
        id: `ev-${Date.now()}-${idx}`,
        type: ev.type,
        minute: ev.minute,
        team: ev.team,
        playerId: ev.playerId,
        playerName: player?.fullName ?? 'Registered Player',
        assistPlayerId: ev.assistPlayerId,
        assistPlayerName: assister?.fullName,
      };
    });
  }

  submitManualMatchResult(organizer: UserAccount, matchId: string, input: ManualResultInput) {
    if (!AccountDomain.canUseRoleFeatures(organizer, UserRole.ORGANIZER)) {
      throw new Error('Only a verified Organizer can submit manual match results.');
    }

    return storeRepository.update((store) => {
      const match = store.matches.find((m) => m.id === matchId);
      if (!match) throw new Error('Match not found.');
      if (match.isAiRecorded) {
        throw new Error(
          'This match is AI-camera recorded. Process it through the AI Camera event feed instead of manual entry.'
        );
      }
      if (match.status === MatchStatus.COMPLETED) {
        throw new Error('Results have already been recorded for this match.');
      }

      const events = this.hydrateEvents(store, input.events);
      const teamByPlayer = new Map<string, 'A' | 'B'>();
      for (const r of match.registrations) {
        teamByPlayer.set(r.playerId, r.team);
      }
      const participantIds = match.registrations.map((r) => r.playerId);
      const winningTeam: 'A' | 'B' | 'DRAW' =
        input.scoreA > input.scoreB ? 'A' : input.scoreB > input.scoreA ? 'B' : 'DRAW';

      const potm = this.computePotm(
        store,
        participantIds,
        winningTeam,
        teamByPlayer,
        events,
        input.scoreA,
        input.scoreB
      );

      match.status = MatchStatus.COMPLETED;
      match.result = {
        scoreA: input.scoreA,
        scoreB: input.scoreB,
        source: 'MANUAL',
        potmPlayerId: potm?.id,
        potmPlayerName: potm?.name,
        events,
        recordedAt: new Date().toISOString(),
      };

      this.applyStatsUpdate(
        store,
        participantIds,
        teamByPlayer,
        input.scoreA,
        input.scoreB,
        events,
        potm?.id
      );

      const orgUser = store.users.find((u) => u.id === match.organizerId);
      if (orgUser?.organizerProfile) {
        orgUser.organizerProfile.successfulMatchesCount += 1;
      }

      return match;
    });
  }

  processAICameraPayload(payload: AICameraPayload) {
    if (!payload.matchId || !payload.cameraSystemId || !Array.isArray(payload.events)) {
      throw new Error('Invalid AI Camera payload: matchId, cameraSystemId, and events are required.');
    }

    return storeRepository.update((store) => {
      const events = this.hydrateEvents(store, payload.events);
      const scoreA = events.filter((e) => e.type === 'GOAL' && e.team === 'A').length;
      const scoreB = events.filter((e) => e.type === 'GOAL' && e.team === 'B').length;
      const winningTeam: 'A' | 'B' | 'DRAW' =
        scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'DRAW';

      // Case 1: Tournament match (all tournament matches are AI-camera recorded)
      if (payload.tournamentId) {
        const tournament = store.tournaments.find((t) => t.id === payload.tournamentId);
        if (!tournament) throw new Error('Unknown tournament ID in AI Camera payload.');

        const tMatch = tournament.matches.find((m) => m.id === payload.matchId);
        if (!tMatch) throw new Error('Unknown tournament match ID in AI Camera payload.');
        if (tMatch.status === 'COMPLETED') {
          throw new Error('This tournament fixture has already been recorded.');
        }

        const teamA = tournament.teams.find((t) => t.id === tMatch.teamAId);
        const teamB = tournament.teams.find((t) => t.id === tMatch.teamBId);

        const teamByPlayer = new Map<string, 'A' | 'B'>();
        const participantIds = new Set<string>();
        teamA?.playerIds.forEach((pid) => {
          teamByPlayer.set(pid, 'A');
          participantIds.add(pid);
        });
        teamB?.playerIds.forEach((pid) => {
          teamByPlayer.set(pid, 'B');
          participantIds.add(pid);
        });
        events.forEach((ev) => {
          participantIds.add(ev.playerId);
          if (!teamByPlayer.has(ev.playerId)) teamByPlayer.set(ev.playerId, ev.team);
          if (ev.assistPlayerId) {
            participantIds.add(ev.assistPlayerId);
            if (!teamByPlayer.has(ev.assistPlayerId)) teamByPlayer.set(ev.assistPlayerId, ev.team);
          }
        });

        const potm = this.computePotm(
          store,
          Array.from(participantIds),
          winningTeam,
          teamByPlayer,
          events,
          scoreA,
          scoreB
        );

        tMatch.events = events;
        const { tournament: updatedTournament, justCompleted } =
          tournamentEngine.recordMatchOutcome(tournament, tMatch.id, scoreA, scoreB, potm);

        this.applyStatsUpdate(
          store,
          Array.from(participantIds),
          teamByPlayer,
          scoreA,
          scoreB,
          events,
          potm?.id
        );

        const orgUser = store.users.find((u) => u.id === tournament.organizerId);
        if (orgUser?.organizerProfile) {
          orgUser.organizerProfile.successfulMatchesCount += 1;
          if (justCompleted) {
            orgUser.organizerProfile.successfulTournamentsCount += 1;
          }
        }

        return {
          kind: 'TOURNAMENT_MATCH' as const,
          scoreA,
          scoreB,
          potm,
          tournament: updatedTournament,
        };
      }

      // Case 2: Standalone Match
      const match = store.matches.find((m) => m.id === payload.matchId);
      if (!match) {
        throw new Error('Unknown match ID in AI Camera payload.');
      }
      if (!match.isAiRecorded) {
        throw new Error(
          'Rejected by AI Camera Adapter: this match is not configured for AI camera recording.'
        );
      }
      if (match.status === MatchStatus.COMPLETED) {
        throw new Error('This match has already been processed.');
      }

      const teamByPlayer = new Map<string, 'A' | 'B'>();
      const participantIds = new Set<string>();
      for (const r of match.registrations) {
        teamByPlayer.set(r.playerId, r.team);
        participantIds.add(r.playerId);
      }
      events.forEach((ev) => {
        participantIds.add(ev.playerId);
        if (!teamByPlayer.has(ev.playerId)) teamByPlayer.set(ev.playerId, ev.team);
      });

      const potm = this.computePotm(
        store,
        Array.from(participantIds),
        winningTeam,
        teamByPlayer,
        events,
        scoreA,
        scoreB
      );

      match.status = MatchStatus.COMPLETED;
      match.result = {
        scoreA,
        scoreB,
        source: 'AI_CAMERA',
        cameraSystemId: payload.cameraSystemId,
        potmPlayerId: potm?.id,
        potmPlayerName: potm?.name,
        events,
        recordedAt: payload.recordedAt || new Date().toISOString(),
      };

      this.applyStatsUpdate(
        store,
        Array.from(participantIds),
        teamByPlayer,
        scoreA,
        scoreB,
        events,
        potm?.id
      );

      const orgUser = store.users.find((u) => u.id === match.organizerId);
      if (orgUser?.organizerProfile) {
        orgUser.organizerProfile.successfulMatchesCount += 1;
      }

      return {
        kind: 'STANDALONE_MATCH' as const,
        scoreA,
        scoreB,
        potm,
        match,
      };
    });
  }
}

export const matchResultService = new MatchResultService();
