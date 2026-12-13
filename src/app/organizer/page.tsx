'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Trophy, X } from 'lucide-react';
import { SponsorshipStatus, TOURNAMENT_FORMAT_LABEL, UserRole } from '@/domain/enums';
import { MatchEntity, SponsorshipRequest, TournamentEntity } from '@/domain/types';
import { cn, formatCurrency } from '@/lib/utils';
import { MatchCard } from '@/components/match/MatchCard';
import {
  SponsorshipStatusChip,
  TournamentStatusChip,
} from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

export default function OrganizerDashboardPage() {
  const { user, isVerifiedRole, loadingSession, pushToast } = useApp();
  const [matches, setMatches] = useState<MatchEntity[]>([]);
  const [tournaments, setTournaments] = useState<TournamentEntity[]>([]);
  const [requests, setRequests] = useState<SponsorshipRequest[]>([]);
  const [tab, setTab] = useState<'requests' | 'matches' | 'tournaments'>('requests');
  const [loading, setLoading] = useState(true);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [mRes, tRes, sRes] = await Promise.all([
        fetch('/api/matches', { cache: 'no-store' }),
        fetch('/api/tournaments', { cache: 'no-store' }),
        fetch('/api/sponsorships', { cache: 'no-store' }),
      ]);
      const [mData, tData, sData] = await Promise.all([
        mRes.json(),
        tRes.json(),
        sRes.json(),
      ]);
      setMatches(mData.matches ?? []);
      setTournaments(tData.tournaments ?? []);
      setRequests(sData.requests ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRespond = async (requestId: string, decision: 'ACCEPT' | 'REJECT') => {
    setBusyReqId(requestId);
    try {
      const res = await fetch(`/api/sponsorships/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast('Action failed', 'error', data.error);
        return;
      }
      pushToast(
        decision === 'ACCEPT' ? 'Sponsorship accepted' : 'Sponsorship rejected',
        decision === 'ACCEPT' ? 'success' : 'info'
      );
      await loadAll();
    } finally {
      setBusyReqId(null);
    }
  };

  if (!loadingSession && !isVerifiedRole(UserRole.ORGANIZER)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase text-ink">
          Organizer dashboard
        </h1>
        <p className="text-sm text-ink-muted">
          Sign in with a verified Organizer account to manage matches, sponsorships, and tournaments.
        </p>
        <Link
          href="/login"
          className="min-h-[40px] px-5 rounded-control bg-primary text-primary-ink font-semibold text-xs inline-flex items-center"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const myMatches = matches.filter((m) => m.organizerId === user?.id);
  const myTournaments = tournaments.filter((t) => t.organizerId === user?.id);
  const myRequests = requests.filter((r) => r.organizerId === user?.id);

  const tabs = [
    { key: 'requests' as const, label: 'Sponsorship requests', count: myRequests.length },
    { key: 'matches' as const, label: 'My matches', count: myMatches.length },
    { key: 'tournaments' as const, label: 'My tournaments', count: myTournaments.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
            Organizer dashboard
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-2 tabular-nums">
            {user?.organizerProfile?.successfulMatchesCount ?? 0} matches completed,{' '}
            {user?.organizerProfile?.successfulTournamentsCount ?? 0} tournaments completed
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/organizer/matches/create"
            className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center transition-colors"
          >
            Create match
          </Link>
          <Link
            href="/organizer/tournaments/create"
            className="min-h-[40px] px-4 rounded-control border border-line-strong hover:border-ink text-ink text-xs font-semibold inline-flex items-center transition-colors"
          >
            Create tournament
          </Link>
        </div>
      </div>

      {/* Underline Tab Bar */}
      <div className="border-b border-line overflow-x-auto no-scrollbar">
        <div role="tablist" aria-label="Organizer sections" className="flex items-center gap-6 min-w-max">
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={cn(
                  'relative pb-3 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors',
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary'
                )}
              >
                <span>{item.label}</span>
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    active ? 'text-volt font-semibold' : 'text-ink-muted'
                  )}
                >
                  {item.count}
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
        <div className="h-44 rounded-card bg-surface animate-pulse border border-line" />
      ) : tab === 'requests' ? (
        myRequests.length === 0 ? (
          <div className="p-10 rounded-card border border-line bg-surface text-center text-sm text-ink-muted">
            No tournament sponsorship requests yet.
          </div>
        ) : (
          /* Separate standalone proposal cards */
          <div className="space-y-4">
            {myRequests.map((req) => (
              <article
                key={req.id}
                className="rounded-card border border-line hover:border-line-strong bg-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-colors"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <SponsorshipStatusChip status={req.status} />
                    <span className="text-xs text-ink-muted tabular-nums">
                      Submitted {req.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-ink leading-tight">
                    {req.proposedTitle}
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Sponsor: <strong className="text-ink font-medium">{req.companyName}</strong> ({req.sponsorName})
                  </p>
                  {req.notes && (
                    <p className="text-sm text-ink-secondary max-w-[68ch] leading-relaxed">
                      {req.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0">
                  <div className="text-left lg:text-right">
                    <div className="text-[11px] text-ink-muted">Proposed prize</div>
                    <div className="font-display text-2xl font-bold tabular-nums text-volt leading-tight">
                      {formatCurrency(req.prizeAmount, req.currency)}
                    </div>
                  </div>

                  {req.status === SponsorshipStatus.PENDING && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyReqId === req.id}
                        onClick={() => handleRespond(req.id, 'REJECT')}
                        className="min-h-[38px] px-3.5 rounded-control border border-signal-error/40 text-signal-error hover:bg-signal-errorSoft text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyReqId === req.id}
                        onClick={() => handleRespond(req.id, 'ACCEPT')}
                        className="min-h-[38px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                        <span>Accept</span>
                      </button>
                    </div>
                  )}

                  {req.status === SponsorshipStatus.ACCEPTED && !req.linkedTournamentId && (
                    <Link
                      href={`/organizer/tournaments/create?sponsorshipId=${req.id}`}
                      className="min-h-[38px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center transition-colors"
                    >
                      Create tournament
                    </Link>
                  )}

                  {req.linkedTournamentId && (
                    <Link
                      href={`/tournaments/${req.linkedTournamentId}`}
                      className="min-h-[38px] px-3.5 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trophy className="w-3.5 h-3.5 text-volt" strokeWidth={2} />
                      <span>Open tournament</span>
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : tab === 'matches' ? (
        myMatches.length === 0 ? (
          <div className="p-10 rounded-card border border-line bg-surface text-center text-sm text-ink-muted">
            You have not created any matches yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {myMatches.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        )
      ) : myTournaments.length === 0 ? (
        <div className="p-10 rounded-card border border-line bg-surface text-center text-sm text-ink-muted">
          No tournaments published yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {myTournaments.map((t) => (
            <Link
              key={t.id}
              href={`/tournaments/${t.id}`}
              className="group p-6 rounded-card border border-line hover:border-line-strong bg-surface flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <TournamentStatusChip status={t.status} />
                <span className="font-display text-2xl font-bold tabular-nums text-volt">
                  {formatCurrency(t.prizeAmount, t.currency)}
                </span>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-ink group-hover:text-volt transition-colors">
                  {t.name}
                </div>
                <div className="text-xs text-ink-muted mt-1">
                  {TOURNAMENT_FORMAT_LABEL[t.format]}, {t.maxTeams} teams, Sponsor: {t.sponsorName}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
