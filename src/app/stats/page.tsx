'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Award, Check, Trophy } from 'lucide-react';
import { AccountStatus, PlayerType } from '@/domain/enums';
import { PlayerStatBucket, UserAccount } from '@/domain/types';
import { cn, padKitNumber } from '@/lib/utils';
import { SkillTierBadge } from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafePlayerWithActive = Omit<UserAccount, 'password'> & {
  activeStats: PlayerStatBucket;
};

interface StatsResponse {
  period: 'monthly' | 'all-time';
  topScorers: SafePlayerWithActive[];
  mostAssists: SafePlayerWithActive[];
  mostMatches: SafePlayerWithActive[];
  goalkeeperSaves: SafePlayerWithActive[];
  overallRanking: SafePlayerWithActive[];
  potw: {
    weekLabel: string;
    totalVotes: number;
    userVotedFor: string | null;
    winner: {
      player: Omit<UserAccount, 'password'>;
      votes: number;
      percentage: number;
    } | null;
    candidates: Array<{
      player: Omit<UserAccount, 'password'>;
      votes: number;
      percentage: number;
    }>;
  };
}

type BoardTab = 'overall' | 'scorers' | 'assists' | 'matches' | 'saves';

const BOARD_TABS: Array<{ key: BoardTab; label: string }> = [
  { key: 'overall', label: 'Overall' },
  { key: 'scorers', label: 'Highest scorer' },
  { key: 'assists', label: 'Most assists' },
  { key: 'matches', label: 'Most matches' },
  { key: 'saves', label: 'Goalkeeper saves' },
];

function ratePerMatch(total: number, matches: number): string {
  if (matches <= 0) return '0.00';
  return (total / matches).toFixed(2);
}

export default function StatsPage() {
  const { user, pushToast } = useApp();
  const [period, setPeriod] = useState<'monthly' | 'all-time'>('all-time');
  const [board, setBoard] = useState<BoardTab>('overall');
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);

  const loadStats = useCallback(async (p: 'monthly' | 'all-time') => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/stats?period=${p}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Could not load rankings right now.');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load rankings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats(period);
  }, [period, loadStats]);

  const handleVote = async (nomineePlayerId: string) => {
    setVotingId(nomineePlayerId);
    try {
      const res = await fetch('/api/stats/potw/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomineePlayerId }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast('Cannot vote', 'error', data.error);
        return;
      }
      pushToast(
        'Vote recorded',
        'success',
        `Your vote for ${data.nomineeName} as Player of the Week is saved.`
      );
      await loadStats(period);
    } finally {
      setVotingId(null);
    }
  };

  const canVote = Boolean(user && user.status === AccountStatus.VERIFIED);

  const activeList: SafePlayerWithActive[] = !stats
    ? []
    : board === 'scorers'
    ? stats.topScorers
    : board === 'assists'
    ? stats.mostAssists
    : board === 'matches'
    ? stats.mostMatches
    : board === 'saves'
    ? stats.goalkeeperSaves
    : stats.overallRanking;

  // Highlight the signed-in user's row if present in this board; otherwise highlight #1 leader
  const highlightedPlayerId =
    user && activeList.some((p) => p.id === user.id)
      ? user.id
      : activeList[0]?.id ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header + Monthly / All-time toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
            Statistics and rankings
          </h1>
        </div>

        <div
          className="inline-flex p-0.5 rounded-control border border-line bg-surface"
          role="tablist"
          aria-label="Statistics timeframe"
        >
          {(['monthly', 'all-time'] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                'min-h-[36px] px-4 rounded-[5px] text-xs font-semibold transition-colors',
                period === p
                  ? 'bg-primary text-primary-ink'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              {p === 'monthly' ? 'Monthly' : 'All-time'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-7 items-start">
        {/* Main Rankings Table (R2 + R15 pattern) */}
        <section className="lg:col-span-8 space-y-4 min-w-0">
          {/* Underline Category Tab Switcher */}
          <div className="border-b border-line overflow-x-auto no-scrollbar">
            <div
              role="tablist"
              aria-label="Leaderboard category"
              className="flex items-center gap-6 min-w-max"
            >
              {BOARD_TABS.map((t) => {
                const active = board === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setBoard(t.key)}
                    className={cn(
                      'relative pb-3 text-sm font-medium whitespace-nowrap transition-colors',
                      active ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary'
                    )}
                  >
                    {t.label}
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
            <div className="rounded-card border border-line bg-surface divide-y divide-line overflow-hidden">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="h-4 w-48 rounded bg-surface-elevated animate-pulse" />
                  <div className="h-4 w-24 rounded bg-surface-elevated animate-pulse" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="p-8 rounded-card border border-signal-error/40 bg-signal-errorSoft text-center space-y-3"
            >
              <AlertTriangle className="w-5 h-5 text-signal-error mx-auto" strokeWidth={2} />
              <p className="text-sm text-ink">{loadError}</p>
              <button
                type="button"
                onClick={() => loadStats(period)}
                className="min-h-[38px] px-4 rounded-control bg-primary text-primary-ink text-xs font-semibold"
              >
                Try again
              </button>
            </div>
          ) : activeList.length === 0 ? (
            <div className="p-8 rounded-card border border-line bg-surface text-center text-sm text-ink-muted">
              No ranked players in this category yet.
            </div>
          ) : (
            <div className="scoreboard-table-wrapper">
              <table className="scoreboard-table">
                <thead>
                  <tr>
                    <th scope="col" className="w-12 text-center">
                      #
                    </th>
                    <th scope="col">
                      {board === 'saves' ? 'Goalkeeper' : 'Player'}
                    </th>

                    {board === 'overall' && (
                      <>
                        <th scope="col" className="text-right">M</th>
                        <th scope="col" className="text-right">G</th>
                        <th scope="col" className="text-right">A</th>
                        <th scope="col" className="text-right">Saves</th>
                        <th scope="col" className="text-right">Win %</th>
                        <th scope="col" className="text-right">POTM</th>
                      </>
                    )}

                    {board === 'scorers' && (
                      <>
                        <th scope="col" className="text-right">M</th>
                        <th scope="col" className="text-right text-ink">Goals</th>
                        <th scope="col" className="text-right">Assists</th>
                        <th scope="col" className="text-right">G / M</th>
                      </>
                    )}

                    {board === 'assists' && (
                      <>
                        <th scope="col" className="text-right">M</th>
                        <th scope="col" className="text-right text-ink">Assists</th>
                        <th scope="col" className="text-right">Goals</th>
                        <th scope="col" className="text-right">A / M</th>
                      </>
                    )}

                    {board === 'matches' && (
                      <>
                        <th scope="col" className="text-right text-ink">Matches</th>
                        <th scope="col" className="text-right">W-D-L</th>
                        <th scope="col" className="text-right">Win %</th>
                        <th scope="col" className="text-right">W/L</th>
                      </>
                    )}

                    {board === 'saves' && (
                      <>
                        <th scope="col" className="text-right">M</th>
                        <th scope="col" className="text-right text-ink">Saves</th>
                        <th scope="col" className="text-right">Conceded</th>
                        <th scope="col" className="text-right">Wins</th>
                        <th scope="col" className="text-right">W/L</th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {activeList.map((player, index) => {
                    const profile = player.playerProfile!;
                    const s = player.activeStats;
                    const isGK = profile.playerType === PlayerType.GOALKEEPER;
                    const isHighlighted = player.id === highlightedPlayerId;
                    const isSelf = user?.id === player.id;

                    return (
                      <tr
                        key={player.id}
                        className={cn(isHighlighted && 'bg-surface-elevated/70')}
                      >
                        <td
                          className={cn(
                            'text-center font-semibold text-xs',
                            index === 0 ? 'text-volt' : 'text-ink-muted'
                          )}
                        >
                          {index + 1}
                        </td>

                        <th
                          scope="row"
                          className={cn(isHighlighted && '!bg-surface-elevated')}
                        >
                          <Link
                            href={`/players/${player.id}`}
                            className="group flex items-center gap-2.5 min-w-[180px]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-ink group-hover:text-volt transition-colors truncate">
                                  {player.fullName}
                                </span>
                                <SkillTierBadge level={profile.skillLevel} tiny />
                                {isSelf && (
                                  <span className="text-[11px] font-medium text-volt">You</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] font-normal text-ink-muted">
                                <span>{isGK ? 'Goalkeeper' : 'Player'}</span>
                                <span>Kit #{padKitNumber(profile.kitNumber)}</span>
                              </div>
                            </div>
                          </Link>
                        </th>

                        {board === 'overall' && (
                          <>
                            <td className="text-right text-sm text-ink-secondary">{s.matchesPlayed}</td>
                            <td className="text-right text-sm font-semibold text-ink">{s.goals}</td>
                            <td className="text-right text-sm text-ink-secondary">{s.assists}</td>
                            <td className="text-right text-sm text-ink-secondary">
                              {isGK ? s.saves : '-'}
                            </td>
                            <td className="text-right text-sm font-medium text-ink">
                              {s.winPercentage}%
                            </td>
                            <td className="text-right text-sm text-ink-secondary">
                              {profile.potmAwards}
                            </td>
                          </>
                        )}

                        {board === 'scorers' && (
                          <>
                            <td className="text-right text-sm text-ink-secondary">{s.matchesPlayed}</td>
                            <td className="text-right text-base font-bold text-ink">{s.goals}</td>
                            <td className="text-right text-sm text-ink-secondary">{s.assists}</td>
                            <td className="text-right text-sm text-ink-muted">
                              {ratePerMatch(s.goals, s.matchesPlayed)}
                            </td>
                          </>
                        )}

                        {board === 'assists' && (
                          <>
                            <td className="text-right text-sm text-ink-secondary">{s.matchesPlayed}</td>
                            <td className="text-right text-base font-bold text-ink">{s.assists}</td>
                            <td className="text-right text-sm text-ink-secondary">{s.goals}</td>
                            <td className="text-right text-sm text-ink-muted">
                              {ratePerMatch(s.assists, s.matchesPlayed)}
                            </td>
                          </>
                        )}

                        {board === 'matches' && (
                          <>
                            <td className="text-right text-base font-bold text-ink">
                              {s.matchesPlayed}
                            </td>
                            <td className="text-right text-sm text-ink-secondary whitespace-nowrap">
                              {s.wins}-{s.draws}-{s.losses}
                            </td>
                            <td className="text-right text-sm font-medium text-ink">
                              {s.winPercentage}%
                            </td>
                            <td className="text-right text-sm text-ink-secondary">
                              {s.winLossRatio}
                            </td>
                          </>
                        )}

                        {board === 'saves' && (
                          <>
                            <td className="text-right text-sm text-ink-secondary">{s.matchesPlayed}</td>
                            <td className="text-right text-base font-bold text-ink">{s.saves}</td>
                            <td className="text-right text-sm text-ink-secondary">
                              {s.goalsConceded}
                            </td>
                            <td className="text-right text-sm text-ink-secondary">{s.wins}</td>
                            <td className="text-right text-sm font-medium text-ink">
                              {s.winLossRatio}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Sidebar: Player of the Week — Single Unified List (Leader pinned #1, never duplicated) */}
        <aside className="lg:col-span-4 rounded-card border border-line bg-surface p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-line">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink leading-none">
                Player of the Week
              </h2>
              <p className="text-xs text-ink-muted mt-1.5 tabular-nums">
                {stats?.potw.weekLabel ?? 'Current week'} ({stats?.potw.totalVotes ?? 0}{' '}
                {stats?.potw.totalVotes === 1 ? 'vote' : 'votes'})
              </p>
            </div>
            <Trophy className="w-5 h-5 text-volt shrink-0 mt-0.5" strokeWidth={2} />
          </div>

          {!canVote && (
            <div className="px-3.5 py-2.5 rounded-control bg-surface-elevated border border-line text-xs text-ink-secondary flex items-center justify-between gap-2">
              <span>Sign in with any verified account to vote.</span>
              <Link
                href="/login"
                className="font-semibold text-ink hover:text-volt shrink-0 transition-colors"
              >
                Sign in
              </Link>
            </div>
          )}

          <div className="divide-y divide-line">
            {(stats?.potw.candidates ?? []).slice(0, 6).map((c, idx) => {
              const isLeader = idx === 0 && c.votes > 0;
              const isSelected = stats?.potw.userVotedFor === c.player.id;
              const isGK = c.player.playerProfile?.playerType === PlayerType.GOALKEEPER;

              return (
                <div key={c.player.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'text-xs font-bold tabular-nums w-4 shrink-0',
                            isLeader ? 'text-volt' : 'text-ink-muted'
                          )}
                        >
                          {idx + 1}
                        </span>
                        <Link
                          href={`/players/${c.player.id}`}
                          className="text-sm font-semibold text-ink hover:text-volt truncate transition-colors"
                        >
                          {c.player.fullName}
                        </Link>
                        {isLeader && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-volt shrink-0">
                            <Award className="w-3 h-3" strokeWidth={2.2} />
                            <span>Leading</span>
                          </span>
                        )}
                      </div>

                      <div className="pl-6 mt-0.5 flex items-center gap-2 text-xs text-ink-muted tabular-nums">
                        <span>
                          {c.votes} {c.votes === 1 ? 'vote' : 'votes'} ({c.percentage}%)
                        </span>
                        {isGK && <span>GK</span>}
                      </div>
                    </div>

                    {canVote && (
                      <button
                        type="button"
                        disabled={votingId === c.player.id}
                        onClick={() => handleVote(c.player.id)}
                        className={cn(
                          'min-h-[32px] px-3 rounded-control text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors disabled:opacity-50',
                          isSelected
                            ? 'bg-primary text-primary-ink'
                            : 'border border-line-strong hover:border-ink text-ink-secondary hover:text-ink'
                        )}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                            <span>Voted</span>
                          </>
                        ) : (
                          <span>Vote</span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="pl-6">
                    <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          isLeader ? 'bg-volt' : 'bg-ink-secondary/60'
                        )}
                        style={{ width: `${c.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
