import { AccountDomain, PlayerDomain } from '../domain/DomainModels';
import { AccountStatus, PlayerType, UserRole } from '../domain/enums';
import { StoreData, UserAccount } from '../domain/types';
import { storeRepository } from '../repositories/JsonFileRepository';
import { AuthService } from './AuthService';

export type StatsPeriod = 'monthly' | 'all-time';

export class PlayerStatsService {
  recomputeGlobalRankings(store: StoreData): void {
    const players = store.users.filter(
      (u) => u.role === UserRole.PLAYER && u.status === AccountStatus.VERIFIED && u.playerProfile
    );

    // Recalculate derived metrics & skill level first
    for (const player of players) {
      if (!player.playerProfile) continue;
      player.playerProfile.monthlyStats = PlayerDomain.recalculateDerivedMetrics(
        player.playerProfile.monthlyStats
      );
      player.playerProfile.allTimeStats = PlayerDomain.recalculateDerivedMetrics(
        player.playerProfile.allTimeStats
      );
      player.playerProfile.skillLevel = PlayerDomain.evaluateSkillLevel(player.playerProfile);
    }

    // Sort by performance score descending
    players.sort(
      (a, b) => PlayerDomain.computePerformanceScore(b) - PlayerDomain.computePerformanceScore(a)
    );

    players.forEach((p, index) => {
      if (p.playerProfile) {
        p.playerProfile.overallRank = index + 1;
      }
    });
  }

  getPublicStats(period: StatsPeriod = 'all-time', currentUserId?: string) {
    const store = storeRepository.read();
    const verifiedPlayers = store.users.filter(
      (u) => u.role === UserRole.PLAYER && u.status === AccountStatus.VERIFIED && u.playerProfile
    );

    const pickStats = (u: UserAccount) =>
      period === 'monthly' ? u.playerProfile!.monthlyStats : u.playerProfile!.allTimeStats;

    const toSummary = (u: UserAccount) => ({
      ...AuthService.sanitizeUser(u),
      activeStats: pickStats(u),
    });

    const outfield = verifiedPlayers.filter(
      (u) => u.playerProfile?.playerType === PlayerType.PLAYER
    );
    const goalkeepers = verifiedPlayers.filter(
      (u) => u.playerProfile?.playerType === PlayerType.GOALKEEPER
    );

    const topScorers = [...outfield]
      .sort((a, b) => pickStats(b).goals - pickStats(a).goals)
      .map(toSummary);

    const mostAssists = [...outfield]
      .sort((a, b) => pickStats(b).assists - pickStats(a).assists)
      .map(toSummary);

    const mostMatches = [...verifiedPlayers]
      .sort((a, b) => pickStats(b).matchesPlayed - pickStats(a).matchesPlayed)
      .map(toSummary);

    const goalkeeperSaves = [...goalkeepers]
      .sort((a, b) => pickStats(b).saves - pickStats(a).saves)
      .map(toSummary);

    const overallRanking = [...verifiedPlayers]
      .sort((a, b) => a.playerProfile!.overallRank - b.playerProfile!.overallRank)
      .map(toSummary);

    // Tally POTW votes
    const tally = new Map<string, number>();
    for (const nomineeId of Object.values(store.potw.votesByUserId)) {
      tally.set(nomineeId, (tally.get(nomineeId) ?? 0) + 1);
    }

    const totalVotes = Object.keys(store.potw.votesByUserId).length;
    const potwCandidates = verifiedPlayers
      .map((p) => ({
        player: AuthService.sanitizeUser(p),
        votes: tally.get(p.id) ?? 0,
        percentage: totalVotes > 0 ? Math.round(((tally.get(p.id) ?? 0) / totalVotes) * 100) : 0,
      }))
      .sort((a, b) => b.votes - a.votes);

    const potwWinner = potwCandidates[0] ?? null;

    return {
      period,
      topScorers,
      mostAssists,
      mostMatches,
      goalkeeperSaves,
      overallRanking,
      potw: {
        weekLabel: store.potw.weekLabel,
        totalVotes,
        userVotedFor: currentUserId ? store.potw.votesByUserId[currentUserId] ?? null : null,
        winner: potwWinner,
        candidates: potwCandidates,
      },
    };
  }

  votePlayerOfTheWeek(voter: UserAccount, nomineePlayerId: string) {
    if (!AccountDomain.isVerified(voter)) {
      throw new Error('Only registered and verified users can vote for Player of the Week.');
    }

    return storeRepository.update((store) => {
      const nominee = store.users.find(
        (u) =>
          u.id === nomineePlayerId &&
          u.role === UserRole.PLAYER &&
          u.status === AccountStatus.VERIFIED
      );
      if (!nominee) {
        throw new Error('Selected Player of the Week nominee was not found.');
      }

      store.potw.votesByUserId[voter.id] = nomineePlayerId;
      return {
        votedFor: nomineePlayerId,
        nomineeName: nominee.fullName,
        totalVotes: Object.keys(store.potw.votesByUserId).length,
      };
    });
  }

  getPlayerProfile(playerId: string) {
    const store = storeRepository.read();
    const player = store.users.find((u) => u.id === playerId && u.role === UserRole.PLAYER);
    if (!player) return null;

    const totalRankedPlayers = store.users.filter(
      (u) => u.role === UserRole.PLAYER && u.status === AccountStatus.VERIFIED && u.playerProfile
    ).length;

    const matchHistory = store.matches
      .filter((m) => m.registrations.some((r) => r.playerId === playerId))
      .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`))
      .map((m) => {
        const reg = m.registrations.find((r) => r.playerId === playerId);
        const events = m.result?.events ?? [];
        const goals = events.filter((e) => e.type === 'GOAL' && e.playerId === playerId).length;
        const assists = events.filter(
          (e) =>
            (e.type === 'ASSIST' && e.playerId === playerId) ||
            (e.type === 'GOAL' && e.assistPlayerId === playerId)
        ).length;
        const saves = events.filter((e) => e.type === 'SAVE' && e.playerId === playerId).length;

        let outcome: 'W' | 'D' | 'L' | null = null;
        if (m.result && reg) {
          const own = reg.team === 'A' ? m.result.scoreA : m.result.scoreB;
          const opp = reg.team === 'A' ? m.result.scoreB : m.result.scoreA;
          outcome = own > opp ? 'W' : own < opp ? 'L' : 'D';
        }

        return {
          ...m,
          playerAppearance: {
            team: reg?.team ?? 'A',
            position: reg?.position ?? PlayerType.PLAYER,
            outcome,
            goals,
            assists,
            saves,
            wonPotm: m.result?.potmPlayerId === playerId,
          },
        };
      });

    const tournamentHistory = store.tournaments
      .filter((t) => t.teams.some((team) => team.playerIds.includes(playerId)))
      .map((t) => {
        const team = t.teams.find((tm) => tm.playerIds.includes(playerId));
        return {
          id: t.id,
          name: t.name,
          format: t.format,
          status: t.status,
          startDate: t.startDate,
          teamName: team?.name ?? 'Registered squad',
          winnerTeamId: t.winnerTeamId,
          teamId: team?.id,
        };
      });

    return {
      player: AuthService.sanitizeUser(player),
      totalRankedPlayers,
      matchHistory,
      tournamentHistory,
    };
  }

  updatePlayerProfile(
    user: UserAccount,
    updates: {
      fullName?: string;
      phone?: string;
      age?: number;
      city?: string;
      playerType?: PlayerType;
      kitNumber?: number;
      preferredFoot?: 'Right' | 'Left' | 'Both';
    }
  ) {
    if (user.role !== UserRole.PLAYER) {
      throw new Error('Only player accounts can edit player profiles.');
    }

    return storeRepository.update((store) => {
      const target = store.users.find((u) => u.id === user.id);
      if (!target || !target.playerProfile) throw new Error('Player profile not found.');

      if (updates.fullName?.trim()) target.fullName = updates.fullName.trim();
      if (updates.phone?.trim()) target.phone = updates.phone.trim();
      if (updates.age && updates.age >= 14 && updates.age <= 65) target.playerProfile.age = updates.age;
      if (updates.city?.trim()) target.playerProfile.city = updates.city.trim();
      if (updates.playerType && Object.values(PlayerType).includes(updates.playerType)) {
        target.playerProfile.playerType = updates.playerType;
      }
      if (updates.kitNumber && updates.kitNumber >= 1 && updates.kitNumber <= 99) {
        target.playerProfile.kitNumber = updates.kitNumber;
      }
      if (updates.preferredFoot) target.playerProfile.preferredFoot = updates.preferredFoot;

      this.recomputeGlobalRankings(store);
      return AuthService.sanitizeUser(target);
    });
  }
}

export const playerStatsService = new PlayerStatsService();
