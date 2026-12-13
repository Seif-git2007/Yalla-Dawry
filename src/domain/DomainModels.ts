import {
  AccountStatus,
  PlayerType,
  SKILL_LEVEL_ORDER,
  SkillLevel,
  TeamSize,
  UserRole,
} from './enums';
import { MatchEntity, PlayerProfile, PlayerStatBucket, UserAccount } from './types';

export class MatchSlotCalculator {
  static readonly REQUIRED_GOALKEEPERS = 2;

  static calculate(teamSize: TeamSize) {
    const totalSpots = teamSize * 2;
    const requiredGoalkeepers = this.REQUIRED_GOALKEEPERS;
    const requiredOutfield = totalSpots - requiredGoalkeepers;
    return { totalSpots, requiredGoalkeepers, requiredOutfield };
  }
}

export class MatchScheduleValidator {
  static readonly MIN_GAP_HOURS = 6;

  static toTimeWindow(date: string, startTime: string, durationMinutes: number) {
    const startMs = new Date(`${date}T${startTime}:00`).getTime();
    const endMs = startMs + durationMinutes * 60 * 1000;
    return { startMs, endMs };
  }

  static checkConflict(
    candidate: Pick<MatchEntity, 'date' | 'startTime' | 'durationMinutes'>,
    existingMatches: MatchEntity[]
  ):
    | { ok: true }
    | {
        ok: false;
        code: 'MATCH_OVERLAP' | 'SIX_HOUR_RULE';
        conflictingMatch: MatchEntity;
        hoursApart: number;
      } {
    const cand = this.toTimeWindow(
      candidate.date,
      candidate.startTime,
      candidate.durationMinutes
    );

    for (const existing of existingMatches) {
      const ex = this.toTimeWindow(
        existing.date,
        existing.startTime,
        existing.durationMinutes
      );

      // Direct overlap check
      if (cand.startMs < ex.endMs && ex.startMs < cand.endMs) {
        return {
          ok: false,
          code: 'MATCH_OVERLAP',
          conflictingMatch: existing,
          hoursApart: 0,
        };
      }

      // Less than 6 hours apart between match start times
      const startDiffHours = Math.abs(cand.startMs - ex.startMs) / (1000 * 60 * 60);
      if (startDiffHours < this.MIN_GAP_HOURS) {
        return {
          ok: false,
          code: 'SIX_HOUR_RULE',
          conflictingMatch: existing,
          hoursApart: Number(startDiffHours.toFixed(1)),
        };
      }
    }

    return { ok: true };
  }
}

export class PlayerDomain {
  static recalculateDerivedMetrics(bucket: PlayerStatBucket): PlayerStatBucket {
    const winPercentage =
      bucket.matchesPlayed > 0
        ? Math.round((bucket.wins / bucket.matchesPlayed) * 100)
        : 0;
    const winLossRatio =
      bucket.losses > 0
        ? Number((bucket.wins / bucket.losses).toFixed(2))
        : Number(bucket.wins.toFixed(2));
    return {
      ...bucket,
      winPercentage,
      winLossRatio,
    };
  }

  static evaluateSkillLevel(profile: PlayerProfile): SkillLevel {
    const stats = profile.allTimeStats;
    if (profile.playerType === PlayerType.GOALKEEPER) {
      const score = stats.saves * 2 + stats.wins * 4 - stats.goalsConceded * 0.5;
      if (score >= 95 && stats.matchesPlayed >= 15) return SkillLevel.PROFESSIONAL;
      if (score >= 45 && stats.matchesPlayed >= 8) return SkillLevel.INTERMEDIATE;
      if (score >= 15 && stats.matchesPlayed >= 3) return SkillLevel.AMATEUR;
      return SkillLevel.BEGINNER;
    }

    const score =
      stats.goals * 3 + stats.assists * 2 + stats.wins * 2 + profile.potmAwards * 4;
    if (score >= 90 && stats.goals >= 18) return SkillLevel.PROFESSIONAL;
    if (score >= 40 && stats.goals >= 7) return SkillLevel.INTERMEDIATE;
    if (score >= 14 && stats.matchesPlayed >= 3) return SkillLevel.AMATEUR;
    return SkillLevel.BEGINNER;
  }

  static meetsTournamentSkillGate(
    playerSkill: SkillLevel,
    requiredSkill: SkillLevel = SkillLevel.INTERMEDIATE
  ): boolean {
    const minimumFloor = Math.max(
      SKILL_LEVEL_ORDER[SkillLevel.INTERMEDIATE],
      SKILL_LEVEL_ORDER[requiredSkill]
    );
    return SKILL_LEVEL_ORDER[playerSkill] >= minimumFloor;
  }

  static computePerformanceScore(user: UserAccount): number {
    const p = user.playerProfile;
    if (!p) return 0;
    const s = p.allTimeStats;
    if (p.playerType === PlayerType.GOALKEEPER) {
      return Math.round(
        s.saves * 3 + s.wins * 6 + p.potmAwards * 12 - s.goalsConceded * 1.2
      );
    }
    return Math.round(
      s.goals * 5 + s.assists * 3.5 + s.wins * 4 + p.potmAwards * 12 + s.winPercentage * 0.4
    );
  }
}

export class AccountDomain {
  static canUseRoleFeatures(user: UserAccount | null, expectedRole: UserRole): boolean {
    if (!user) return false;
    return user.status === AccountStatus.VERIFIED && user.role === expectedRole;
  }

  static isVerified(user: UserAccount | null): boolean {
    return Boolean(user && user.status === AccountStatus.VERIFIED);
  }
}
