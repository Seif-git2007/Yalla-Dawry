'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award } from 'lucide-react';
import { MatchStatus } from '@/domain/enums';
import { MatchEntity, TournamentEntity, UserAccount } from '@/domain/types';
import { formatCurrency, formatMatchDate } from '@/lib/utils';
import { MatchCard } from '@/components/match/MatchCard';
import { PlayerCard } from '@/components/player/PlayerCard';
import { TournamentStatusChip } from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafePlayer = Omit<UserAccount, 'password'>;

export default function HomePage() {
  const { user } = useApp();
  const [openMatches, setOpenMatches] = useState<MatchEntity[]>([]);
  const [tournaments, setTournaments] = useState<TournamentEntity[]>([]);
  const [potwWinner, setPotwWinner] = useState<{
    player: SafePlayer;
    votes: number;
    percentage: number;
  } | null>(null);
  const [topPlayers, setTopPlayers] = useState<SafePlayer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/matches').then((r) => r.json()),
      fetch('/api/tournaments').then((r) => r.json()),
      fetch('/api/stats?period=all-time').then((r) => r.json()),
    ])
      .then(([mData, tData, sData]) => {
        const allMatches: MatchEntity[] = mData.matches ?? [];
        setOpenMatches(allMatches.filter((m) => m.status === MatchStatus.OPEN).slice(0, 3));
        setTournaments((tData.tournaments ?? []).slice(0, 3));
        setPotwWinner(sData.potw?.winner ?? null);
        setTopPlayers((sData.overallRanking ?? []).slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  const nextMatch = openMatches[0] ?? null;

  return (
    <div className="space-y-20">
      {/* Calm Editorial Hero — Neutral Graphite Canvas, Trophy Art Desaturated, Single Volt Accent */}
      <section className="relative overflow-hidden border-b border-line bg-[#0e0f11] text-[#f3f4f6]">
        <img
          src="/images/hero-trophy.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-left opacity-35 grayscale contrast-125 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0e0f11]/60 via-[#0e0f11]/88 to-[#0e0f11]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <h1 className="font-display font-black italic uppercase leading-[0.9] tracking-tight text-[clamp(3rem,7vw,5.5rem)]">
              <span className="block text-[#f3f4f6]">FOOTBALL</span>
              <span className="block text-[#f3f4f6]">TOURNAMENT</span>
              <span className="block text-[#beee38]">MANAGEMENT</span>
            </h1>
            <p className="mt-5 text-base text-[#b2b8c2] max-w-[48ch] leading-relaxed">
              Book local 5 to 9-a-side matches, compete in sponsored cups, and track your career stats.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/matches"
                className="min-h-[46px] px-6 rounded-control bg-[#f3f4f6] hover:bg-[#e2e5ea] text-[#0e0f11] font-semibold text-sm inline-flex items-center gap-2 transition-colors"
              >
                Find a Match
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>
              <Link
                href="/tournaments"
                className="min-h-[46px] px-5 rounded-control border border-white/15 hover:border-white/30 bg-white/[0.03] text-[#f3f4f6] font-medium text-sm inline-flex items-center transition-colors"
              >
                Tournaments
              </Link>
              {!user && (
                <Link
                  href="/register"
                  className="min-h-[46px] px-4 text-sm font-medium text-[#b2b8c2] hover:text-white inline-flex items-center"
                >
                  Create account
                </Link>
              )}
            </div>
          </div>

          {/* Right: Single Calm Next Match Spotlight (instead of 3 dense stacked blocks) */}
          <div className="lg:col-span-5">
            {nextMatch && (
              <Link
                href={`/matches/${nextMatch.id}`}
                className="block rounded-card border border-white/10 hover:border-white/20 bg-[#16181b]/90 backdrop-blur-md p-6 space-y-4 transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-[#7e8692]">
                  <span className="font-medium text-[#beee38]">Next Kick-Off</span>
                  <span className="tabular-nums">
                    {formatMatchDate(nextMatch.date)}, {nextMatch.startTime}
                  </span>
                </div>
                <div>
                  <div className="font-display text-3xl font-bold text-[#f3f4f6]">
                    {nextMatch.title}
                  </div>
                  <div className="text-sm text-[#b2b8c2] mt-1">{nextMatch.location}</div>
                </div>
                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-[#f3f4f6] font-medium tabular-nums">
                    {nextMatch.totalSpots - nextMatch.registrations.length} spots open ({nextMatch.teamSize}-a-side)
                  </span>
                  <span className="text-[#b2b8c2] inline-flex items-center gap-1">
                    Open match <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Upcoming Matches — Clean 3-Card Row */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl font-bold text-ink">Upcoming Matches</h2>
          <Link
            href="/matches"
            className="text-sm font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1"
          >
            All matches <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-card bg-surface animate-pulse border border-line" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {openMatches.map((m) => (
              <MatchCard key={m.id} match={m} currentUserId={user?.id} />
            ))}
          </div>
        )}
      </section>

      {/* Top Ranked Players + Quiet POTW Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl font-bold text-ink">Top Players</h2>
          <Link
            href="/stats"
            className="text-sm font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1"
          >
            Rankings & POTW <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {topPlayers.map((p, idx) => (
            <PlayerCard key={p.id} player={p} variant="tile" rankOverride={idx + 1} />
          ))}
        </div>

        {potwWinner && (
          <div className="p-5 rounded-card border border-line bg-surface flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-control bg-surface-elevated border border-line flex items-center justify-center text-volt shrink-0">
                <Award className="w-5 h-5" strokeWidth={2} />
              </div>
              <div>
                <div className="text-xs text-ink-muted">
                  Player of the Week ({potwWinner.percentage}% of votes)
                </div>
                <div className="font-display text-2xl font-bold text-ink">
                  {potwWinner.player.fullName}
                </div>
              </div>
            </div>
            <Link
              href="/stats"
              className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-sm font-medium inline-flex items-center gap-2 shrink-0"
            >
              Vote
            </Link>
          </div>
        )}
      </section>

      {/* Tournaments — Minimal Scannable Cards (no description paragraphs) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl font-bold text-ink">Tournaments</h2>
          <Link
            href="/tournaments"
            className="text-sm font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1"
          >
            All tournaments <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {tournaments.map((t) => (
            <Link
              key={t.id}
              href={`/tournaments/${t.id}`}
              className="group rounded-card border border-line hover:border-line-strong bg-surface p-5 flex flex-col justify-between gap-5 transition-colors"
            >
              <div className="space-y-2.5">
                <TournamentStatusChip status={t.status} />
                <h3 className="font-display text-2xl font-bold text-ink group-hover:text-volt transition-colors">
                  {t.name}
                </h3>
                <div className="text-xs text-ink-muted capitalize">
                  {t.format.replace('_', '-').toLowerCase()}, {t.maxTeams} teams
                </div>
              </div>
              <div className="pt-4 border-t border-line flex items-baseline justify-between">
                <span className="text-xs text-ink-muted tabular-nums">{t.startDate}</span>
                <span className="font-display text-2xl font-bold tabular-nums text-ink">
                  {formatCurrency(t.prizeAmount, t.currency)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
