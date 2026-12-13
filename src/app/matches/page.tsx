'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Filter,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  UserPlus,
  X,
} from 'lucide-react';
import { MatchStatus, PlayerType, TeamSize, UserRole } from '@/domain/enums';
import { MatchEntity } from '@/domain/types';
import { cn } from '@/lib/utils';
import { MatchCard } from '@/components/match/MatchCard';
import { useApp } from '@/components/providers/AppProvider';

interface ConflictBanner {
  matchId: string;
  message: string;
  conflictingMatch?: { id: string; title: string; date: string; startTime: string };
}

export default function MatchesPage() {
  const { user, isVerifiedRole, pushToast } = useApp();
  const [matches, setMatches] = useState<MatchEntity[]>([]);
  const [loading, setLoading] = useState(true);

  const [areaFilter, setAreaFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState<TeamSize | 'ALL'>('ALL');
  const [openSpotsOnly, setOpenSpotsOnly] = useState(false);
  const [aiOnly, setAiOnly] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictBanner | null>(null);

  const loadMatches = useCallback(async () => {
    try {
      const res = await fetch('/api/matches', { cache: 'no-store' });
      const data = await res.json();
      setMatches(data.matches ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const areas = useMemo(() => {
    const set = new Set(matches.map((m) => m.area));
    return ['ALL', ...Array.from(set)];
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (areaFilter !== 'ALL' && m.area !== areaFilter) return false;
      if (dateFilter && m.date !== dateFilter) return false;
      if (sizeFilter !== 'ALL' && m.teamSize !== sizeFilter) return false;
      if (openSpotsOnly && m.status !== MatchStatus.OPEN) return false;
      if (aiOnly && !m.isAiRecorded) return false;
      return true;
    });
  }, [matches, areaFilter, dateFilter, sizeFilter, openSpotsOnly, aiOnly]);

  const resetFilters = () => {
    setAreaFilter('ALL');
    setDateFilter('');
    setSizeFilter('ALL');
    setOpenSpotsOnly(false);
    setAiOnly(false);
  };

  const handleJoin = async (matchId: string) => {
    setJoiningId(matchId);
    setConflict(null);
    try {
      const res = await fetch(`/api/matches/${matchId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          position: user?.playerProfile?.playerType ?? PlayerType.PLAYER,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setConflict({
          matchId,
          message: data.error || 'Could not join match.',
          conflictingMatch: data.conflictingMatch,
        });
        pushToast('Registration blocked', 'error', data.error);
        return;
      }
      pushToast('Joined match', 'success', 'Your spot is confirmed on the roster.');
      await loadMatches();
    } finally {
      setJoiningId(null);
    }
  };

  const canJoinAsPlayer = isVerifiedRole(UserRole.PLAYER);

  const filterControls = (
    <div className="space-y-5">
      <div>
        <label htmlFor="f-area" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
          Location / Area
        </label>
        <select
          id="f-area"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="w-full min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
        >
          {areas.map((a) => (
            <option key={a} value={a}>
              {a === 'ALL' ? 'All pitches' : a}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-date" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
          Exact Date
        </label>
        <input
          id="f-date"
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
        />
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
          Team Size (5 to 9 a-side)
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setSizeFilter('ALL')}
            className={cn(
              'min-h-[38px] rounded-control border text-xs font-medium',
              sizeFilter === 'ALL'
                ? 'border-primary bg-primary text-primary-ink'
                : 'border-line bg-surface-elevated text-ink-secondary'
            )}
          >
            Any
          </button>
          {([5, 6, 7, 8, 9] as TeamSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSizeFilter(sz)}
              className={cn(
                'min-h-[38px] rounded-control border text-xs font-medium tabular-nums',
                sizeFilter === sz
                  ? 'border-primary bg-primary text-primary-ink'
                  : 'border-line bg-surface-elevated text-ink-secondary'
              )}
            >
              {sz}v{sz}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-line">
        <label className="flex items-center gap-3 cursor-pointer min-h-[36px]">
          <input
            type="checkbox"
            checked={openSpotsOnly}
            onChange={(e) => setOpenSpotsOnly(e.target.checked)}
            className="w-4 h-4 accent-[var(--accent-volt)]"
          />
          <span className="text-sm text-ink">Available spots only</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer min-h-[36px]">
          <input
            type="checkbox"
            checked={aiOnly}
            onChange={(e) => setAiOnly(e.target.checked)}
            className="w-4 h-4 accent-[var(--signal-rec)]"
          />
          <span className="text-sm text-ink">AI-camera recorded only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full min-h-[42px] rounded-control border border-line-strong hover:border-volt text-xs font-semibold text-ink-secondary hover:text-ink inline-flex items-center justify-center gap-1.5"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-black uppercase tracking-wide text-ink">
            Matches
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="lg:hidden min-h-[44px] px-4 rounded-control border border-line-strong bg-surface text-sm font-semibold text-ink inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4 text-volt" />
            Filters
          </button>
          {isVerifiedRole(UserRole.ORGANIZER) && (
            <Link
              href="/organizer/matches/create"
              className="min-h-[42px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-sm font-medium inline-flex items-center"
            >
              Create Match
            </Link>
          )}
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-[270px_1fr] gap-7 items-start">
        <aside className="hidden lg:block sticky top-24 p-5 rounded-control border border-line bg-surface">
          <div className="flex items-center gap-2 pb-4 mb-4 border-b border-line">
            <Filter className="w-4 h-4 text-volt" />
            <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Filters</h2>
          </div>
          {filterControls}
        </aside>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="tabular-nums font-medium">
              Showing {filteredMatches.length} of {matches.length} matches
            </span>
            {canJoinAsPlayer && (
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <Shield className="w-3.5 h-3.5 text-volt" />
                Joining as:{' '}
                <strong className="text-ink">
                  {user?.playerProfile?.playerType === PlayerType.GOALKEEPER
                    ? 'Goalkeeper'
                    : 'Regular Player'}
                </strong>
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 rounded-control bg-surface animate-pulse border border-line" />
              ))}
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="p-10 rounded-control border border-line bg-surface text-center space-y-3">
              <h3 className="font-display text-2xl font-bold uppercase text-ink">
                No matches match your filters
              </h3>
              <p className="text-sm text-ink-muted max-w-md mx-auto">
                Widen the date range, clear location filters, or create a match if you are an organizer.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-5 rounded-control bg-volt text-volt-ink text-sm font-bold"
              >
                Show all matches
              </button>
            </div>
          ) : (
            filteredMatches.map((m) => {
              const alreadyIn = Boolean(user && m.registrations.some((r) => r.playerId === user.id));
              const showConflict = conflict && conflict.matchId === m.id;

              return (
                <div key={m.id} className="space-y-2">
                  <MatchCard
                    match={m}
                    currentUserId={user?.id}
                    actionSlot={
                      canJoinAsPlayer && m.status === MatchStatus.OPEN && !alreadyIn ? (
                        <button
                          type="button"
                          disabled={joiningId === m.id}
                          onClick={() => handleJoin(m.id)}
                          className="min-h-[36px] px-3.5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {joiningId === m.id ? 'Joining...' : 'Join'}
                        </button>
                      ) : null
                    }
                  />

                  {showConflict && (
                    <div
                      role="alert"
                      className="p-4 rounded-control bg-signal-errorSoft border border-signal-error/45 flex flex-wrap items-start justify-between gap-3 text-sm"
                    >
                      <div className="flex items-start gap-2.5 text-signal-error">
                        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">Cannot register for this match</div>
                          <p className="text-ink text-xs sm:text-sm mt-0.5">{conflict.message}</p>
                        </div>
                      </div>
                      {conflict.conflictingMatch && (
                        <Link
                          href={`/matches/${conflict.conflictingMatch.id}`}
                          className="min-h-[36px] px-3 rounded-control border border-signal-error/50 text-xs font-bold text-ink hover:bg-surface inline-flex items-center shrink-0"
                        >
                          View {conflict.conflictingMatch.title}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {mobileSheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/70 backdrop-blur-sm">
          <div className="bg-surface border-t border-line-strong rounded-t-2xl p-5 max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-line">
              <h2 className="font-display text-2xl font-extrabold uppercase">Filter Matches</h2>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close filters"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-control border border-line"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterControls}
            <button
              type="button"
              onClick={() => setMobileSheetOpen(false)}
              className="mt-5 w-full min-h-[46px] rounded-control bg-volt text-volt-ink font-bold text-sm"
            >
              Apply Filters ({filteredMatches.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
