'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MatchEntity, SponsorshipRequest, TournamentEntity } from '@/domain/types';
import { TOURNAMENT_FORMAT_LABEL, UserRole } from '@/domain/enums';
import { cn, formatCurrency } from '@/lib/utils';
import {
  AIRecordingBadge,
  MatchStatusChip,
  SponsorshipStatusChip,
  TournamentStatusChip,
} from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type OversightTab = 'tournaments' | 'matches' | 'sponsorships';

export default function AdminOversightPage() {
  const { isVerifiedRole } = useApp();
  const [matches, setMatches] = useState<MatchEntity[]>([]);
  const [tournaments, setTournaments] = useState<TournamentEntity[]>([]);
  const [sponsorships, setSponsorships] = useState<SponsorshipRequest[]>([]);
  const [tab, setTab] = useState<OversightTab>('tournaments');

  useEffect(() => {
    Promise.all([
      fetch('/api/matches', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/tournaments', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/sponsorships', { cache: 'no-store' }).then((r) => r.json()),
    ]).then(([m, t, s]) => {
      setMatches(m.matches ?? []);
      setTournaments(t.tournaments ?? []);
      setSponsorships(s.requests ?? []);
    });
  }, []);

  if (!isVerifiedRole(UserRole.ADMIN)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-ink">
          Administrator access only
        </h1>
      </div>
    );
  }

  const tabs: Array<{ key: OversightTab; label: string; count: number }> = [
    { key: 'tournaments', label: 'Tournaments', count: tournaments.length },
    { key: 'matches', label: 'Matches', count: matches.length },
    { key: 'sponsorships', label: 'Sponsorship requests', count: sponsorships.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="pb-5 border-b border-line">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
          System oversight
        </h1>
      </div>

      {/* Focused Tabs so Admin sees one quiet, dense table at a time */}
      <div className="border-b border-line overflow-x-auto no-scrollbar">
        <div role="tablist" aria-label="Oversight tables" className="flex items-center gap-6 min-w-max">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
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
                  {t.count}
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

      {tab === 'tournaments' && (
        <div
          tabIndex={0}
          role="region"
          aria-label="Tournaments oversight"
          className="scoreboard-table-wrapper"
        >
          <table className="scoreboard-table">
            <thead>
              <tr>
                <th>Tournament</th>
                <th>Format</th>
                <th>Status</th>
                <th>Sponsor</th>
                <th>Prize</th>
                <th>Organizer</th>
              </tr>
            </thead>
            <tbody>
              {tournaments.map((t) => (
                <tr key={t.id}>
                  <th scope="row">
                    <Link href={`/tournaments/${t.id}`} className="text-sm font-semibold text-ink hover:text-volt">
                      {t.name}
                    </Link>
                  </th>
                  <td className="text-xs text-ink-secondary">
                    {TOURNAMENT_FORMAT_LABEL[t.format]}
                  </td>
                  <td>
                    <TournamentStatusChip status={t.status} />
                  </td>
                  <td className="text-xs text-ink-secondary">{t.sponsorName}</td>
                  <td className="text-xs font-semibold tabular-nums text-ink">
                    {formatCurrency(t.prizeAmount, t.currency)}
                  </td>
                  <td className="text-xs text-ink-muted">{t.organizerName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'matches' && (
        <div
          tabIndex={0}
          role="region"
          aria-label="Matches oversight"
          className="scoreboard-table-wrapper"
        >
          <table className="scoreboard-table">
            <thead>
              <tr>
                <th>Match</th>
                <th>Kick-off</th>
                <th>Spots</th>
                <th>Capture</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id}>
                  <th scope="row">
                    <Link href={`/matches/${m.id}`} className="text-sm font-semibold text-ink hover:text-volt">
                      {m.title}
                    </Link>
                  </th>
                  <td className="text-xs tabular-nums text-ink-secondary">
                    {m.date} {m.startTime}
                  </td>
                  <td className="text-xs tabular-nums text-ink">
                    {m.registrations.length}/{m.totalSpots} ({m.teamSize}v{m.teamSize})
                  </td>
                  <td>
                    <AIRecordingBadge recorded={m.isAiRecorded} />
                  </td>
                  <td>
                    <MatchStatusChip status={m.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sponsorships' && (
        <div
          tabIndex={0}
          role="region"
          aria-label="Sponsorships oversight"
          className="scoreboard-table-wrapper"
        >
          <table className="scoreboard-table">
            <thead>
              <tr>
                <th>Proposal</th>
                <th>Sponsor</th>
                <th>Organizer</th>
                <th>Prize</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sponsorships.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="text-sm font-semibold text-ink">
                    {s.proposedTitle}
                  </th>
                  <td className="text-xs text-ink-secondary">{s.companyName}</td>
                  <td className="text-xs text-ink-secondary">{s.organizerName}</td>
                  <td className="text-xs font-semibold tabular-nums text-ink">
                    {formatCurrency(s.prizeAmount, s.currency)}
                  </td>
                  <td>
                    <SponsorshipStatusChip status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
