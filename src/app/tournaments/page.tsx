'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, Medal, Trophy } from 'lucide-react';
import {
  SKILL_LEVEL_LABEL,
  SKILL_LEVEL_ORDER,
  SkillLevel,
  TOURNAMENT_FORMAT_LABEL,
  TournamentStatus,
  UserRole,
} from '@/domain/enums';
import { TournamentEntity } from '@/domain/types';
import { cn, formatCurrency, formatMatchDate } from '@/lib/utils';
import {
  AIRecordingBadge,
  SkillTierBadge,
  TournamentStatusChip,
} from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

const TABS: Array<{ key: 'ALL' | TournamentStatus; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: TournamentStatus.UPCOMING, label: 'Upcoming' },
  { key: TournamentStatus.ONGOING, label: 'Ongoing' },
  { key: TournamentStatus.COMPLETED, label: 'Previous' },
];

export default function TournamentsPage() {
  const { user, isVerifiedRole } = useApp();
  const [tournaments, setTournaments] = useState<TournamentEntity[]>([]);
  const [tab, setTab] = useState<'ALL' | TournamentStatus>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/tournaments', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setTournaments(d.tournaments ?? []))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(
    () => ({
      ALL: tournaments.length,
      [TournamentStatus.UPCOMING]: tournaments.filter(
        (t) => t.status === TournamentStatus.UPCOMING
      ).length,
      [TournamentStatus.ONGOING]: tournaments.filter(
        (t) => t.status === TournamentStatus.ONGOING
      ).length,
      [TournamentStatus.COMPLETED]: tournaments.filter(
        (t) => t.status === TournamentStatus.COMPLETED
      ).length,
    }),
    [tournaments]
  );

  const filtered =
    tab === 'ALL' ? tournaments : tournaments.filter((t) => t.status === tab);

  const playerSkill = user?.playerProfile?.skillLevel;
  const isPlayerBelowIntermediate =
    isVerifiedRole(UserRole.PLAYER) &&
    playerSkill !== undefined &&
    SKILL_LEVEL_ORDER[playerSkill] < SKILL_LEVEL_ORDER[SkillLevel.INTERMEDIATE];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
          Tournaments
        </h1>
        {isVerifiedRole(UserRole.ORGANIZER) && (
          <Link
            href="/organizer/tournaments/create"
            className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center transition-colors"
          >
            Create tournament
          </Link>
        )}
      </div>

      {/* Intermediate+ skill gate shown BEFORE any join button (Section 2.8) */}
      {isPlayerBelowIntermediate && playerSkill && (
        <div className="px-4 py-3 rounded-control border border-signal-warning/35 bg-signal-warningSoft flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-ink">
            <Lock className="w-4 h-4 text-signal-warning shrink-0" strokeWidth={2} />
            <span>
              Tournament registration requires <strong>Intermediate</strong> skill level or higher.
              Your current level is <strong>{SKILL_LEVEL_LABEL[playerSkill]}</strong>.
            </span>
          </div>
          <Link
            href="/matches"
            className="text-xs font-semibold text-ink hover:text-volt underline underline-offset-4 shrink-0"
          >
            Play matches to level up
          </Link>
        </div>
      )}

      {/* Underline Status Tabs: All, Upcoming, Ongoing, Previous */}
      <div className="border-b border-line overflow-x-auto no-scrollbar">
        <div
          className="flex items-center gap-6 min-w-max"
          role="tablist"
          aria-label="Tournament status"
        >
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={cn(
                  'relative pb-3 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors',
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary'
                )}
              >
                <span>{t.label}</span>
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    active ? 'text-volt font-semibold' : 'text-ink-muted'
                  )}
                >
                  {counts[t.key]}
                </span>
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-volt rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-56 rounded-card bg-surface animate-pulse border border-line"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 rounded-card border border-line bg-surface text-center space-y-2">
          <h2 className="text-lg font-semibold text-ink">No tournaments in this view</h2>
          <p className="text-sm text-ink-muted">
            Switch between Upcoming, Ongoing, and Previous tournaments above.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((t) => {
            const totalSpots = t.maxTeams * t.playersPerTeam;
            const filledSpots = t.teams.reduce((sum, tm) => sum + tm.playerIds.length, 0);
            const openSpots = Math.max(0, totalSpots - filledSpots);

            return (
              <Link
                key={t.id}
                href={`/tournaments/${t.id}`}
                className="group rounded-card border border-line hover:border-line-strong bg-surface p-6 flex flex-col justify-between gap-5 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <TournamentStatusChip status={t.status} />
                      <AIRecordingBadge recorded={t.isAiRecorded} />
                    </div>
                    <SkillTierBadge level={t.requiredSkillLevel} tiny />
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="font-display text-3xl font-bold tracking-wide text-ink group-hover:text-volt transition-colors leading-tight">
                        {t.name}
                      </h2>
                      <div className="text-xs text-ink-muted mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                        <span>{TOURNAMENT_FORMAT_LABEL[t.format]}</span>
                        <span>
                          {t.maxTeams} teams, {t.playersPerTeam} per team
                        </span>
                        <span>Sponsor: {t.sponsorName}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display text-2xl font-bold tabular-nums text-volt leading-none">
                        {formatCurrency(t.prizeAmount, t.currency)}
                      </div>
                      <div className="text-[11px] text-ink-muted mt-1">Prize pool</div>
                    </div>
                  </div>

                  {t.status === TournamentStatus.COMPLETED && t.winnerTeamName && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-volt" strokeWidth={2} />
                        <span>
                          Winner: <strong className="text-ink">{t.winnerTeamName}</strong>
                        </span>
                      </span>
                      {t.runnerUpTeamName && (
                        <span className="inline-flex items-center gap-1.5">
                          <Medal className="w-3.5 h-3.5 text-ink-muted" strokeWidth={2} />
                          <span>Runner-up: {t.runnerUpTeamName}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-line flex items-center justify-between gap-3 text-xs text-ink-muted tabular-nums">
                  <span>
                    {formatMatchDate(t.startDate)} to {formatMatchDate(t.endDate)}
                  </span>
                  <span className="font-medium text-ink group-hover:text-volt transition-colors">
                    {t.status === TournamentStatus.COMPLETED
                      ? 'View results'
                      : openSpots > 0
                      ? `${openSpots} spots open`
                      : 'Rosters full'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
