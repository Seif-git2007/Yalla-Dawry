'use client';

import React from 'react';
import Link from 'next/link';
import { Award, ChevronRight } from 'lucide-react';
import { PlayerType, SKILL_LEVEL_ORDER, SkillLevel } from '@/domain/enums';
import { PlayerStatBucket, UserAccount } from '@/domain/types';
import { padKitNumber } from '@/lib/utils';
import { SkillTierBadge } from '../ui/StatusChip';

type SafePlayer = Omit<UserAccount, 'password'>;

interface PlayerCardProps {
  player: SafePlayer;
  variant: 'row' | 'tile' | 'profile';
  period?: 'monthly' | 'all-time';
  rankOverride?: number;
  totalRanked?: number;
  highlightMetric?: { label: string; value: string | number };
  actionSlot?: React.ReactNode;
}

export function PlayerCard({
  player,
  variant,
  period = 'all-time',
  rankOverride,
  totalRanked,
  highlightMetric,
  actionSlot,
}: PlayerCardProps) {
  const profile = player.playerProfile;
  if (!profile) return null;

  const stats: PlayerStatBucket =
    period === 'monthly' ? profile.monthlyStats : profile.allTimeStats;
  const isGK = profile.playerType === PlayerType.GOALKEEPER;
  const rank = rankOverride ?? profile.overallRank;
  const tournamentEligible =
    SKILL_LEVEL_ORDER[profile.skillLevel] >= SKILL_LEVEL_ORDER[SkillLevel.INTERMEDIATE];

  // 1) LIST ROW VARIANT — calm, scannable, neutral graphite
  if (variant === 'row') {
    return (
      <Link
        href={`/players/${player.id}`}
        className="group flex items-center justify-between gap-4 px-4 py-3.5 rounded-control border border-line bg-surface hover:border-line-strong hover:bg-surface-elevated transition-colors"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-8 font-display text-2xl font-bold tabular-nums text-ink-muted shrink-0">
            #{rank}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-semibold text-ink truncate group-hover:text-volt transition-colors">
                {player.fullName}
              </span>
              <span className="text-xs text-ink-muted tabular-nums">
                Kit #{padKitNumber(profile.kitNumber)}
              </span>
              <SkillTierBadge level={profile.skillLevel} compact />
            </div>
            <div className="text-xs text-ink-muted mt-0.5">
              {isGK ? 'Goalkeeper' : 'Player'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 shrink-0 tabular-nums">
          {highlightMetric ? (
            <div className="text-end">
              <div className="font-display text-2xl font-bold leading-none text-ink">
                {highlightMetric.value}
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5">{highlightMetric.label}</div>
            </div>
          ) : isGK ? (
            <div className="hidden sm:flex items-center gap-6 text-end">
              <div>
                <div className="font-display text-xl font-bold leading-none text-ink">
                  {stats.saves}
                </div>
                <div className="text-[11px] text-ink-muted">Saves</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold leading-none text-ink">
                  {stats.goalsConceded}
                </div>
                <div className="text-[11px] text-ink-muted">Conceded</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold leading-none text-ink">
                  {stats.wins}
                </div>
                <div className="text-[11px] text-ink-muted">Wins</div>
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-6 text-end">
              <div>
                <div className="font-display text-xl font-bold leading-none text-ink">
                  {stats.goals}
                </div>
                <div className="text-[11px] text-ink-muted">Goals</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold leading-none text-ink">
                  {stats.assists}
                </div>
                <div className="text-[11px] text-ink-muted">Assists</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold leading-none text-ink">
                  {stats.winPercentage}%
                </div>
                <div className="text-[11px] text-ink-muted">Win</div>
              </div>
            </div>
          )}
          <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-ink transition-colors" />
        </div>
      </Link>
    );
  }

  // 2) COLLECTIBLE GRID TILE — Rank large, Kit number small, calm neutral graphite frame
  if (variant === 'tile') {
    return (
      <div className="relative overflow-hidden rounded-card border border-line hover:border-line-strong bg-surface p-6 flex flex-col justify-between transition-colors">
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-3 end-4 font-display text-[6.5rem] font-black italic leading-none tracking-tighter text-ink/[0.04] tabular-nums"
        >
          #{rank}
        </span>

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-4xl font-black italic leading-none tabular-nums text-volt">
                #{rank}
              </span>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                Kit #{padKitNumber(profile.kitNumber)}
              </span>
            </div>
            <SkillTierBadge level={profile.skillLevel} compact />
          </div>

          <div className="mt-5">
            <Link
              href={`/players/${player.id}`}
              className="font-display text-2xl font-bold tracking-wide text-ink hover:text-volt transition-colors block truncate"
            >
              {player.fullName}
            </Link>
            <div className="text-xs text-ink-muted mt-1">
              {isGK ? 'Goalkeeper' : 'Player'}, {profile.city}
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 pt-4 border-t border-line">
          {isGK ? (
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div>
                <div className="font-display text-2xl font-bold leading-none text-ink">
                  {stats.saves}
                </div>
                <div className="text-xs text-ink-muted mt-1">Saves</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold leading-none text-ink">
                  {stats.goalsConceded}
                </div>
                <div className="text-xs text-ink-muted mt-1">Conceded</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold leading-none text-ink">
                  {stats.winLossRatio}
                </div>
                <div className="text-xs text-ink-muted mt-1">W/L</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div>
                <div className="font-display text-2xl font-bold leading-none text-ink">
                  {stats.goals}
                </div>
                <div className="text-xs text-ink-muted mt-1">Goals</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold leading-none text-ink">
                  {stats.assists}
                </div>
                <div className="text-xs text-ink-muted mt-1">Assists</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold leading-none text-ink">
                  {stats.winPercentage}%
                </div>
                <div className="text-xs text-ink-muted mt-1">Win</div>
              </div>
            </div>
          )}

          {actionSlot && <div className="mt-4 pt-3 border-t border-line">{actionSlot}</div>}
        </div>
      </div>
    );
  }

  // 3) FULL COLLECTIBLE PROFILE CARD — Rank as large hero number, Kit # small, GK saves/conceded
  return (
    <div className="relative overflow-hidden rounded-card border border-line-strong bg-surface p-6 flex flex-col justify-between">
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-10 end-4 font-display text-[8.5rem] font-black italic leading-none tracking-tighter text-ink/[0.04] tabular-nums"
      >
        #{rank}
      </span>

      <div className="relative z-10">
        {/* Top Row: Large Rank + Small Kit Number + Skill Tier */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Overall rank{totalRanked ? ` of ${totalRanked}` : ''}
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-display text-6xl font-black italic leading-none tracking-tight tabular-nums text-volt">
                #{rank}
              </span>
              <span className="px-2 py-0.5 rounded-[4px] border border-line-strong bg-surface-elevated text-xs font-semibold tabular-nums text-ink-secondary">
                Kit #{padKitNumber(profile.kitNumber)}
              </span>
            </div>
          </div>

          <SkillTierBadge level={profile.skillLevel} />
        </div>

        {/* Identity */}
        <div className="mt-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide leading-tight text-ink">
            {player.fullName}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-secondary">
            <span className="font-medium text-ink">{isGK ? 'Goalkeeper' : 'Player'}</span>
            <span className="tabular-nums">Age {profile.age}</span>
            <span>{profile.city}</span>
          </div>
        </div>

        {/* Tournament Eligibility & POTM Row */}
        <div className="mt-5 pt-4 border-t border-line space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-muted">Tournaments</span>
            <span
              className={
                tournamentEligible ? 'font-medium text-ink' : 'font-medium text-ink-muted'
              }
            >
              {tournamentEligible ? 'Eligible (Intermediate+)' : 'Requires Intermediate'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-muted">Player of the Match</span>
            {profile.potmAwards > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink tabular-nums">
                <Award className="w-3.5 h-3.5 text-volt" strokeWidth={2} />
                <span>{profile.potmAwards}</span>
              </span>
            ) : (
              <span className="text-ink-muted tabular-nums">0</span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom 4-Metric Collectible Strip */}
      <div className="relative z-10 mt-6 pt-5 border-t border-line">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-3">
          {period === 'monthly' ? 'This month' : 'All-time'}
        </div>
        {isGK ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.saves}
              </div>
              <div className="text-xs text-ink-muted mt-1">Saves</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.goalsConceded}
              </div>
              <div className="text-xs text-ink-muted mt-1">Conceded</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.wins}
              </div>
              <div className="text-xs text-ink-muted mt-1">Wins</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.winLossRatio}
              </div>
              <div className="text-xs text-ink-muted mt-1">W/L</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.goals}
              </div>
              <div className="text-xs text-ink-muted mt-1">Goals</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.assists}
              </div>
              <div className="text-xs text-ink-muted mt-1">Assists</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-ink leading-none">
                {stats.winPercentage}%
              </div>
              <div className="text-xs text-ink-muted mt-1">Win %</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-ink leading-none whitespace-nowrap">
                {stats.wins}-{stats.draws}-{stats.losses}
              </div>
              <div className="text-xs text-ink-muted mt-1">W-D-L</div>
            </div>
          </div>
        )}
        {actionSlot && <div className="mt-5">{actionSlot}</div>}
      </div>
    </div>
  );
}
