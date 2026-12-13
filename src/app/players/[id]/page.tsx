'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  ChevronDown,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Send,
  Trophy,
} from 'lucide-react';
import {
  MatchStatus,
  PlayerType,
  SKILL_LEVEL_LABEL,
  TOURNAMENT_FORMAT_LABEL,
  TournamentFormat,
  TournamentStatus,
  UserRole,
} from '@/domain/enums';
import { MatchEntity, UserAccount } from '@/domain/types';
import { cn, formatMatchDate } from '@/lib/utils';
import { PlayerCard } from '@/components/player/PlayerCard';
import { DialogModal } from '@/components/ui/DialogModal';
import { AIRecordingBadge, TournamentStatusChip } from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafePlayer = Omit<UserAccount, 'password'>;

interface MatchHistoryItem extends MatchEntity {
  playerAppearance?: {
    team: 'A' | 'B';
    position: PlayerType;
    outcome: 'W' | 'D' | 'L' | null;
    goals: number;
    assists: number;
    saves: number;
    wonPotm: boolean;
  };
}

interface TournamentHistoryItem {
  id: string;
  name: string;
  format: TournamentFormat;
  status: TournamentStatus;
  startDate: string;
  teamName: string;
  winnerTeamId?: string;
  teamId?: string;
}

type HistoryFilter = 'ALL' | 'COMPLETED' | 'UPCOMING';

function formatPerMatch(total: number, matches: number): string {
  if (matches <= 0) return '0.00';
  return (total / matches).toFixed(2);
}

export default function PlayerProfilePage() {
  const params = useParams<{ id: string }>();
  const { user, isVerifiedRole, pushToast } = useApp();

  const [player, setPlayer] = useState<SafePlayer | null>(null);
  const [totalRanked, setTotalRanked] = useState<number>(0);
  const [history, setHistory] = useState<MatchHistoryItem[]>([]);
  const [tournaments, setTournaments] = useState<TournamentHistoryItem[]>([]);
  const [period, setPeriod] = useState<'monthly' | 'all-time'>('all-time');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('ALL');
  const [openSections, setOpenSections] = useState<{
    record: boolean;
    matches: boolean;
    tournaments: boolean;
  }>({
    record: false,
    matches: false,
    tournaments: false,
  });
  const [loading, setLoading] = useState(true);

  const toggleSection = (key: 'record' | 'matches' | 'tournaments') => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const [loadError, setLoadError] = useState<string | null>(null);

  const [contactOpen, setContactOpen] = useState(false);
  const [messageText, setMessageText] = useState('');

  const fetchProfile = () => {
    setLoading(true);
    setLoadError(null);
    fetch(`/api/players/${params.id}`, { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 404) return null;
        if (!r.ok) throw new Error('Could not load player profile.');
        return r.json();
      })
      .then((d) => {
        if (d) {
          setPlayer(d.player);
          setTotalRanked(d.totalRankedPlayers ?? 0);
          setHistory(d.matchHistory ?? []);
          setTournaments(d.tournamentHistory ?? []);
        } else {
          setPlayer(null);
        }
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Could not load player profile.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'COMPLETED') {
      return history.filter((m) => m.status === MatchStatus.COMPLETED);
    }
    if (historyFilter === 'UPCOMING') {
      return history.filter(
        (m) => m.status === MatchStatus.OPEN || m.status === MatchStatus.FULL
      );
    }
    return history;
  }, [history, historyFilter]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="h-6 w-36 rounded bg-surface-elevated animate-pulse" />
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-96 rounded-card bg-surface border border-line animate-pulse" />
          <div className="lg:col-span-8 space-y-5">
            <div className="h-28 rounded-card bg-surface border border-line animate-pulse" />
            <div className="h-64 rounded-card bg-surface border border-line animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold uppercase text-ink">
          Could not load player
        </h1>
        <p className="text-sm text-ink-secondary">{loadError}</p>
        <button
          type="button"
          onClick={fetchProfile}
          className="min-h-[40px] px-4 rounded-control bg-primary text-primary-ink text-xs font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!player || !player.playerProfile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase text-ink">Player not found</h1>
        <Link href="/stats" className="text-sm font-semibold text-volt hover:underline">
          Back to rankings
        </Link>
      </div>
    );
  }

  const profile = player.playerProfile;
  const isGK = profile.playerType === PlayerType.GOALKEEPER;
  const isSponsor = isVerifiedRole(UserRole.SPONSOR);
  const isSelf = user?.id === player.id;
  const activeStats = period === 'monthly' ? profile.monthlyStats : profile.allTimeStats;

  const totalDecided = Math.max(1, activeStats.wins + activeStats.draws + activeStats.losses);
  const winBarPct = Math.round((activeStats.wins / totalDecided) * 100);
  const drawBarPct = Math.round((activeStats.draws / totalDecided) * 100);
  const lossBarPct = Math.max(0, 100 - winBarPct - drawBarPct);

  // Sofascore-inspired 5-tile summary strip tailored for Outfield vs Goalkeeper
  const summaryTiles = isGK
    ? [
        { label: 'Matches', value: activeStats.matchesPlayed },
        { label: 'Saves', value: activeStats.saves, accent: true },
        { label: 'Conceded', value: activeStats.goalsConceded },
        { label: 'Win %', value: `${activeStats.winPercentage}%` },
        { label: 'POTM', value: profile.potmAwards },
      ]
    : [
        { label: 'Matches', value: activeStats.matchesPlayed },
        { label: 'Goals', value: activeStats.goals, accent: true },
        { label: 'Assists', value: activeStats.assists },
        { label: 'Win %', value: `${activeStats.winPercentage}%` },
        { label: 'POTM', value: profile.potmAwards },
      ];

  // FotMob-inspired stacked hairline stat breakdown rows
  const breakdownRows = isGK
    ? [
        { label: 'Saves per match', value: formatPerMatch(activeStats.saves, activeStats.matchesPlayed) },
        {
          label: 'Goals conceded per match',
          value: formatPerMatch(activeStats.goalsConceded, activeStats.matchesPlayed),
        },
        {
          label: 'Saves per goal conceded',
          value:
            activeStats.goalsConceded > 0
              ? (activeStats.saves / activeStats.goalsConceded).toFixed(2)
              : activeStats.saves > 0
              ? `${activeStats.saves}.00`
              : '0.00',
        },
        { label: 'Win-to-loss ratio', value: String(activeStats.winLossRatio) },
        { label: 'Win percentage', value: `${activeStats.winPercentage}%` },
        { label: 'Player of the Match awards', value: String(profile.potmAwards) },
      ]
    : [
        { label: 'Goals per match', value: formatPerMatch(activeStats.goals, activeStats.matchesPlayed) },
        {
          label: 'Assists per match',
          value: formatPerMatch(activeStats.assists, activeStats.matchesPlayed),
        },
        { label: 'Goal contributions (G + A)', value: String(activeStats.goals + activeStats.assists) },
        { label: 'Win-to-loss ratio', value: String(activeStats.winLossRatio) },
        { label: 'Win percentage', value: `${activeStats.winPercentage}%` },
        { label: 'Player of the Match awards', value: String(profile.potmAwards) },
      ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/stats"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          <span>Back to rankings</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Monthly / All-time Segmented Control */}
          <div
            role="tablist"
            aria-label="Statistics period"
            className="inline-flex p-0.5 rounded-control border border-line bg-surface"
          >
            {(['monthly', 'all-time'] as const).map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={period === p}
                onClick={() => setPeriod(p)}
                className={cn(
                  'min-h-[36px] px-3.5 rounded-[5px] text-xs font-semibold transition-colors',
                  period === p
                    ? 'bg-primary text-primary-ink'
                    : 'text-ink-secondary hover:text-ink'
                )}
              >
                {p === 'monthly' ? 'Monthly' : 'All-time'}
              </button>
            ))}
          </div>

          {isSelf && (
            <Link
              href="/player/profile"
              className="min-h-[38px] px-3.5 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Edit profile</span>
            </Link>
          )}

          {isSponsor && (
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="min-h-[38px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Contact player</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Layout (FotMob / Sofascore inspired) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Collectible Card + Bio & Contact Key-Value Grid */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <PlayerCard
            player={player}
            variant="profile"
            period={period}
            totalRanked={totalRanked}
          />

          {/* Compact Bio & Contact Details (FotMob 2-col key-value pattern) */}
          <section className="rounded-card border border-line bg-surface p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Player details
            </h2>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Category</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {isGK ? 'Goalkeeper' : 'Player'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Skill level</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {SKILL_LEVEL_LABEL[profile.skillLevel]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Age</dt>
                <dd className="font-medium text-ink tabular-nums mt-0.5">{profile.age}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Preferred foot</dt>
                <dd className="font-medium text-ink mt-0.5">{profile.preferredFoot}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-ink-muted">Location</dt>
                <dd className="font-medium text-ink mt-0.5">{profile.city}</dd>
              </div>
            </dl>

            <div className="pt-3.5 border-t border-line space-y-2 text-xs">
              <div className="flex items-center gap-2 text-ink-secondary">
                <Mail className="w-3.5 h-3.5 text-ink-muted shrink-0" strokeWidth={2} />
                <span className="truncate">{player.email}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary tabular-nums">
                <Phone className="w-3.5 h-3.5 text-ink-muted shrink-0" strokeWidth={2} />
                <span>{player.phone}</span>
              </div>
            </div>
          </section>
        </div>

        {/* Right Main Column: Summary Strip, W-D-L Record & Efficiency, Match Log, Tournaments */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Season Summary Strip (Sofascore 5-tile horizontal strip) */}
          <section className="rounded-card border border-line bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                {period === 'monthly' ? 'Monthly summary' : 'All-time summary'}
              </h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {activeStats.matchesPlayed}{' '}
                {activeStats.matchesPlayed === 1 ? 'match' : 'matches'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
              {summaryTiles.map((tile) => (
                <div
                  key={tile.label}
                  className="p-3.5 rounded-control bg-surface-elevated border border-line"
                >
                  <div className="text-xs text-ink-muted">{tile.label}</div>
                  <div
                    className={cn(
                      'font-display text-3xl font-bold leading-none mt-1.5',
                      tile.accent ? 'text-volt' : 'text-ink'
                    )}
                  >
                    {tile.value}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Collapsible Record & Efficiency Breakdown (collapsed by default) */}
          <section className="rounded-card border border-line bg-surface overflow-hidden">
            <button
              type="button"
              aria-expanded={openSections.record}
              onClick={() => toggleSection('record')}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-elevated/50 transition-colors"
            >
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                Record and efficiency
              </h2>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs sm:text-sm font-medium tabular-nums text-ink-secondary whitespace-nowrap">
                  {activeStats.wins}W - {activeStats.draws}D - {activeStats.losses}L
                </span>
                <ChevronDown
                  className={cn(
                    'w-4 h-4 text-ink-muted transition-transform duration-150',
                    openSections.record && 'rotate-180 text-ink'
                  )}
                  strokeWidth={2}
                />
              </div>
            </button>

            {openSections.record && (
              <div className="px-5 pb-5 pt-4 border-t border-line space-y-5">
                {/* Segmented W-D-L Distribution Bar */}
                <div className="space-y-2">
                  <div
                    className="h-2.5 w-full rounded-full overflow-hidden flex bg-surface-muted"
                    aria-label={`Wins ${activeStats.wins}, Draws ${activeStats.draws}, Losses ${activeStats.losses}`}
                  >
                    {activeStats.wins > 0 && (
                      <div
                        className="h-full bg-signal-success"
                        style={{ width: `${winBarPct}%` }}
                      />
                    )}
                    {activeStats.draws > 0 && (
                      <div
                        className="h-full bg-ink-muted/60"
                        style={{ width: `${drawBarPct}%` }}
                      />
                    )}
                    {activeStats.losses > 0 && (
                      <div
                        className="h-full bg-signal-error/85"
                        style={{ width: `${lossBarPct}%` }}
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-ink-secondary">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-signal-success" aria-hidden="true" />
                        <span>Wins {activeStats.wins}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-ink-muted/60" aria-hidden="true" />
                        <span>Draws {activeStats.draws}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-signal-error/85" aria-hidden="true" />
                        <span>Losses {activeStats.losses}</span>
                      </span>
                    </div>
                    <span className="text-ink-muted">
                      W/L ratio <strong className="text-ink font-semibold">{activeStats.winLossRatio}</strong>
                    </span>
                  </div>
                </div>

                {/* Stacked Hairline Key-Value Stat Table */}
                <div className="divide-y divide-line border-t border-line">
                  {breakdownRows.map((row) => (
                    <div
                      key={row.label}
                      className="py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-ink-secondary">{row.label}</span>
                      <span className="font-semibold text-ink tabular-nums">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 3. Collapsible Match-by-Match History (collapsed by default) */}
          <section className="rounded-card border border-line bg-surface overflow-hidden">
            <button
              type="button"
              aria-expanded={openSections.matches}
              onClick={() => toggleSection('matches')}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-elevated/50 transition-colors"
            >
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                Matches ({history.length})
              </h2>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-ink-muted tabular-nums">
                  {history.filter((m) => m.status === MatchStatus.COMPLETED).length} completed,{' '}
                  {history.filter((m) => m.status === MatchStatus.OPEN || m.status === MatchStatus.FULL).length}{' '}
                  upcoming
                </span>
                <ChevronDown
                  className={cn(
                    'w-4 h-4 text-ink-muted transition-transform duration-150',
                    openSections.matches && 'rotate-180 text-ink'
                  )}
                  strokeWidth={2}
                />
              </div>
            </button>

            {openSections.matches && (
              <div className="px-5 pb-5 pt-4 border-t border-line space-y-4">
                <div className="flex justify-end">
                  <div
                    role="tablist"
                    aria-label="Filter match history"
                    className="inline-flex p-0.5 rounded-control border border-line bg-surface-elevated text-xs"
                  >
                    {([
                      { id: 'ALL', label: 'All' },
                      { id: 'COMPLETED', label: 'Completed' },
                      { id: 'UPCOMING', label: 'Upcoming' },
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={historyFilter === tab.id}
                        onClick={() => setHistoryFilter(tab.id)}
                        className={cn(
                          'min-h-[30px] px-3 rounded-[4px] font-medium transition-colors',
                          historyFilter === tab.id
                            ? 'bg-primary text-primary-ink'
                            : 'text-ink-secondary hover:text-ink'
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredHistory.length === 0 ? (
                  <p className="text-sm text-ink-muted py-3">
                    No {historyFilter === 'ALL' ? '' : historyFilter.toLowerCase() + ' '}matches recorded for this player yet.
                  </p>
                ) : (
                  <div className="divide-y divide-line border-t border-line">
                    {filteredHistory.map((m) => {
                      const app = m.playerAppearance;
                      const isCompleted = m.status === MatchStatus.COMPLETED && m.result;
                      const statParts: string[] = [];
                      if (app) {
                        if (app.goals > 0) statParts.push(`${app.goals}G`);
                        if (app.assists > 0) statParts.push(`${app.assists}A`);
                        if (app.saves > 0) statParts.push(`${app.saves} saves`);
                      }

                      return (
                        <Link
                          key={m.id}
                          href={`/matches/${m.id}`}
                          className="py-3.5 px-2 -mx-2 rounded-control hover:bg-surface-elevated/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm text-ink">{m.title}</span>
                              {app?.wonPotm && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-volt">
                                  <Award className="w-3.5 h-3.5" strokeWidth={2} />
                                  <span>POTM</span>
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-muted tabular-nums">
                              <span>
                                {formatMatchDate(m.date)}, {m.startTime}
                              </span>
                              <span className="truncate">{m.location}</span>
                              {app && <span>Team {app.team}</span>}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3.5 shrink-0 tabular-nums">
                            {statParts.length > 0 && (
                              <span className="text-xs font-medium text-ink-secondary">
                                {statParts.join(', ')}
                              </span>
                            )}

                            <AIRecordingBadge recorded={m.isAiRecorded} />

                            {isCompleted && m.result ? (
                              <div className="inline-flex items-center gap-2">
                                {app?.outcome && (
                                  <span
                                    className={cn(
                                      'w-5 h-5 rounded-[4px] text-[11px] font-bold inline-flex items-center justify-center',
                                      app.outcome === 'W' &&
                                        'bg-signal-successSoft text-signal-success',
                                      app.outcome === 'D' &&
                                        'bg-surface-muted text-ink-secondary',
                                      app.outcome === 'L' &&
                                        'bg-signal-errorSoft text-signal-error'
                                    )}
                                  >
                                    {app.outcome}
                                  </span>
                                )}
                                <span className="font-display text-lg font-bold text-ink">
                                  {m.result.scoreA}-{m.result.scoreB}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-ink-muted">Upcoming</span>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 4. Collapsible Tournament Appearances (collapsed by default) */}
          {tournaments.length > 0 && (
            <section className="rounded-card border border-line bg-surface overflow-hidden">
              <button
                type="button"
                aria-expanded={openSections.tournaments}
                onClick={() => toggleSection('tournaments')}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-elevated/50 transition-colors"
              >
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                  Tournaments ({tournaments.length})
                </h2>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-ink-muted tabular-nums">
                    {tournaments.filter((t) => t.status === TournamentStatus.ONGOING).length} ongoing
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-ink-muted transition-transform duration-150',
                      openSections.tournaments && 'rotate-180 text-ink'
                    )}
                    strokeWidth={2}
                  />
                </div>
              </button>

              {openSections.tournaments && (
                <div className="px-5 pb-5 border-t border-line">
                  <div className="divide-y divide-line">
                    {tournaments.map((t) => {
                      const wonTournament = Boolean(t.winnerTeamId && t.winnerTeamId === t.teamId);
                      return (
                        <Link
                          key={t.id}
                          href={`/tournaments/${t.id}`}
                          className="py-3 px-2 -mx-2 rounded-control hover:bg-surface-elevated/60 transition-colors flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-ink">{t.name}</span>
                              {wonTournament && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-volt">
                                  <Trophy className="w-3.5 h-3.5" strokeWidth={2} />
                                  <span>Winner</span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-ink-muted mt-0.5 tabular-nums">
                              {t.teamName}, {TOURNAMENT_FORMAT_LABEL[t.format]}, {formatMatchDate(t.startDate)}
                            </div>
                          </div>
                          <TournamentStatusChip status={t.status} />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Sponsor Direct Contact Modal */}
      <DialogModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${player.fullName}`}
        subtitle="Sponsor outreach using player's verified contact details"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-control bg-surface-elevated border border-line space-y-2 text-sm">
            <div className="flex items-center gap-2.5 text-ink">
              <Mail className="w-4 h-4 text-ink-muted" strokeWidth={2} />
              <span>{player.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-ink">
              <Phone className="w-4 h-4 text-ink-muted" strokeWidth={2} />
              <span className="tabular-nums">{player.phone}</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setContactOpen(false);
              setMessageText('');
              pushToast(
                'Message sent',
                'success',
                `Sponsorship outreach delivered to ${player.fullName}.`
              );
            }}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="spon-msg"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5"
              >
                Outreach note
              </label>
              <textarea
                id="spon-msg"
                required
                rows={4}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={`Hi ${player.fullName}, we noticed your performance on YallaDawry and would like to discuss sponsorship...`}
                className="w-full p-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="min-h-[40px] px-4 rounded-control border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Send message</span>
              </button>
            </div>
          </form>
        </div>
      </DialogModal>
    </div>
  );
}
