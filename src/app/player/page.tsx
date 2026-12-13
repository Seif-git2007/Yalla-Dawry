'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Trophy } from 'lucide-react';
import { MatchStatus, UserRole } from '@/domain/enums';
import { MatchEntity } from '@/domain/types';
import { MatchCard } from '@/components/match/MatchCard';
import { PlayerCard } from '@/components/player/PlayerCard';
import { useApp } from '@/components/providers/AppProvider';

export default function PlayerHomePage() {
  const { user, isVerifiedRole, loadingSession } = useApp();
  const [matches, setMatches] = useState<MatchEntity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/matches', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setMatches(d.matches ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (!loadingSession && !isVerifiedRole(UserRole.PLAYER)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-black uppercase">Player Workspace</h1>
        <p className="text-sm text-ink-muted">
          Sign in with a verified Player account to view your upcoming fixtures and career card.
        </p>
        <Link href="/login" className="min-h-[44px] px-5 rounded-control bg-volt text-volt-ink font-bold text-sm inline-flex items-center">
          Log in as Player
        </Link>
      </div>
    );
  }

  const joinedMatches = matches.filter(
    (m) =>
      user &&
      m.status !== MatchStatus.CANCELLED &&
      m.registrations.some((r) => r.playerId === user.id)
  );
  const suggestedMatches = matches
    .filter(
      (m) =>
        m.status === MatchStatus.OPEN &&
        (!user || !m.registrations.some((r) => r.playerId === user.id))
    )
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="grid lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-5">
          {user && <PlayerCard player={user} variant="profile" />}
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-ink">
              Your Matches
            </h1>
            <Link
              href="/tournaments"
              className="min-h-[40px] px-4 rounded-control border border-line-pitch bg-volt-soft text-volt text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Trophy className="w-4 h-4" />
              Browse Tournaments
            </Link>
          </div>

          {loading ? (
            <div className="h-44 rounded-control bg-surface animate-pulse border border-line" />
          ) : joinedMatches.length === 0 ? (
            <div className="p-8 rounded-control border border-line bg-surface text-center space-y-3">
              <Calendar className="w-8 h-8 text-volt mx-auto" />
              <div className="font-display text-2xl font-bold uppercase">No upcoming matches yet</div>
              <p className="text-sm text-ink-muted">
                Browse open matches below and claim an outfield or goalkeeper spot.
              </p>
              <Link
                href="/matches"
                className="min-h-[42px] px-5 rounded-control bg-volt text-volt-ink text-sm font-bold inline-flex items-center gap-1.5"
              >
                Find a match <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {joinedMatches.map((m) => (
                <MatchCard key={m.id} match={m} currentUserId={user?.id} />
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="space-y-4 pt-6 border-t border-line">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl font-black uppercase text-ink">
            Suggested Open Matches
          </h2>
          <Link href="/matches" className="text-sm font-semibold text-volt hover:underline">
            Explore all
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {suggestedMatches.map((m) => (
            <MatchCard key={m.id} match={m} currentUserId={user?.id} />
          ))}
        </div>
      </section>
    </div>
  );
}
