'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  Check,
  ChevronDown,
  ClipboardEdit,
  Clock,
  MapPin,
  Radio,
  Shield,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { MatchStatus, PlayerType, UserRole } from '@/domain/enums';
import { MatchEntity, UserAccount } from '@/domain/types';
import { cn, formatMatchDate, padKitNumber } from '@/lib/utils';
import { AIRecordingBadge, MatchStatusChip } from '@/components/ui/StatusChip';
import { PitchLineup } from '@/components/match/PitchLineup';
import { MatchEventTimeline } from '@/components/match/MatchEventTimeline';
import { ManualResultModal } from '@/components/match/ManualResultModal';
import { AICameraSimulatorModal } from '@/components/ai-camera/AICameraSimulatorModal';
import { useApp } from '@/components/providers/AppProvider';

type SafeUser = Omit<UserAccount, 'password'>;

interface OrganizerSummary {
  id: string;
  fullName: string;
  organizationName?: string;
  city?: string;
  successfulMatchesCount: number;
  successfulTournamentsCount: number;
}

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, isVerifiedRole, pushToast } = useApp();

  const [match, setMatch] = useState<MatchEntity | null>(null);
  const [organizer, setOrganizer] = useState<OrganizerSummary | null>(null);
  const [allPlayers, setAllPlayers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [conflictError, setConflictError] = useState<{
    message: string;
    conflictingMatch?: { id: string; title: string; date?: string; startTime?: string };
  } | null>(null);
  const [simOpen, setSimOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [completedLineupOpen, setCompletedLineupOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const [mRes, uRes] = await Promise.all([
        fetch(`/api/matches/${params.id}`, { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);
      if (mRes.status === 404) {
        setMatch(null);
      } else if (!mRes.ok) {
        throw new Error('Could not load match details.');
      } else {
        const mData = await mRes.json();
        setMatch(mData.match);
        setOrganizer(mData.organizer ?? null);
      }
      if (uRes.ok) {
        const uData = await uRes.json();
        setAllPlayers(
          (uData.users ?? []).filter(
            (u: SafeUser) => u.role === UserRole.PLAYER && u.playerProfile
          )
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load match details.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegister = async (position: PlayerType, team?: 'A' | 'B') => {
    if (!match) return;
    setActionLoading(true);
    setConflictError(null);
    try {
      const res = await fetch(`/api/matches/${match.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ position, ...(team ? { team } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setConflictError({
          message: data.error || 'Could not register for this match.',
          conflictingMatch: data.conflictingMatch,
        });
        return;
      }
      setMatch(data.match);
      const assigned = data.match.registrations.find(
        (r: { playerId: string; team: 'A' | 'B' }) => r.playerId === user?.id
      );
      pushToast(
        'Joined match',
        'success',
        `Confirmed on Team ${assigned?.team ?? team ?? 'A'} as ${
          position === PlayerType.GOALKEEPER ? 'Goalkeeper' : 'Player'
        }.`
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!match) return;
    setActionLoading(true);
    setConflictError(null);
    try {
      const res = await fetch(`/api/matches/${match.id}/register`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setMatch(data.match);
        pushToast('Left match', 'info', 'Your spot is now open for other players.');
      }
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="h-5 w-32 rounded bg-surface-elevated animate-pulse" />
        <div className="h-56 rounded-card bg-surface border border-line animate-pulse" />
        <div className="h-[420px] rounded-card bg-surface border border-line animate-pulse" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold uppercase text-ink">
          Could not load match
        </h1>
        <p className="text-sm text-ink-secondary">{loadError}</p>
        <button
          type="button"
          onClick={loadData}
          className="min-h-[40px] px-4 rounded-control bg-primary text-primary-ink text-xs font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase text-ink">Match not found</h1>
        <Link href="/matches" className="text-sm font-semibold text-volt hover:underline">
          Back to matches
        </Link>
      </div>
    );
  }

  const userRegistration = user
    ? match.registrations.find((r) => r.playerId === user.id)
    : undefined;
  const isJoined = Boolean(userRegistration);
  const gkFilled = match.registrations.filter((r) => r.position === PlayerType.GOALKEEPER).length;
  const outfieldFilled = match.registrations.filter((r) => r.position === PlayerType.PLAYER).length;
  const spotsLeft = Math.max(0, match.totalSpots - match.registrations.length);
  const isFull = match.status === MatchStatus.FULL || (match.status === MatchStatus.OPEN && spotsLeft === 0);
  const isOpen = match.status === MatchStatus.OPEN && !isFull;

  const teamA = match.registrations.filter((r) => r.team === 'A');
  const teamB = match.registrations.filter((r) => r.team === 'B');
  const canJoinAsPlayer = isVerifiedRole(UserRole.PLAYER);
  const isOwnerOrganizer =
    isVerifiedRole(UserRole.ORGANIZER) && user?.id === match.organizerId;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/matches"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        <span>Back to matches</span>
      </Link>

      {/* Main Match Header Card */}
      <section className="rounded-card border border-line bg-surface p-5 sm:p-7 space-y-5">
        {/* Top Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-ink tabular-nums">
              {match.teamSize}-a-side
            </span>
            <AIRecordingBadge recorded={match.isAiRecorded} />
            <MatchStatusChip status={match.status} />
          </div>

          {/* Organizer + Real Track Record (R9 + Spec) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
            <span>
              Organized by <strong className="text-ink font-semibold">{match.organizerName}</strong>
              {organizer?.organizationName ? ` (${organizer.organizationName})` : ''}
            </span>
            {organizer && (
              <span className="tabular-nums text-ink-muted">
                {organizer.successfulMatchesCount} matches completed,{' '}
                {organizer.successfulTournamentsCount} tournaments completed
              </span>
            )}
          </div>
        </div>

        {/* Title & Logistics */}
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-tight">
            {match.title}
          </h1>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-secondary">
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Calendar className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={2} />
              <span>{formatMatchDate(match.date)}</span>
            </span>
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Clock className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={2} />
              <span>
                {match.startTime} ({match.durationMinutes} min)
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={2} />
              <span>{match.location}</span>
            </span>
          </div>
        </div>

        {/* Completed Scoreboard Banner */}
        {match.status === MatchStatus.COMPLETED && match.result && (
          <div className="p-5 rounded-control bg-surface-elevated border border-line-strong flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-ink-muted">
                Final score ({match.result.source === 'AI_CAMERA' ? `AI Camera ${match.result.cameraSystemId}` : 'Manual entry'})
              </div>
              <div className="font-display text-4xl sm:text-5xl font-bold tabular-nums text-volt mt-1 leading-none">
                Team A {match.result.scoreA} - {match.result.scoreB} Team B
              </div>
            </div>
            {match.result.potmPlayerName && (
              <div className="px-4 py-3 rounded-control bg-surface border border-line-strong flex items-center gap-3">
                <Award className="w-5 h-5 text-volt shrink-0" strokeWidth={2} />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Player of the Match
                  </div>
                  <Link
                    href={`/players/${match.result.potmPlayerId}`}
                    className="font-display text-xl font-bold uppercase text-ink hover:text-volt transition-colors"
                  >
                    {match.result.potmPlayerName}
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Match One-Tap Registration Bar (R5 states: joined, full, open, conflict) */}
        {match.status !== MatchStatus.COMPLETED && match.status !== MatchStatus.CANCELLED && (
          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm tabular-nums">
              <span className="text-ink-secondary">
                Outfield <strong className="text-ink font-semibold">{outfieldFilled}/{match.requiredOutfield}</strong>
              </span>
              <span className="text-ink-secondary">
                Goalkeepers{' '}
                <strong
                  className={cn(
                    'font-semibold',
                    gkFilled >= match.requiredGoalkeepers ? 'text-signal-warning' : 'text-ink'
                  )}
                >
                  {gkFilled}/{match.requiredGoalkeepers}
                </strong>
              </span>
              <span className="text-xs text-ink-muted">
                {isFull ? 'All spots filled' : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {canJoinAsPlayer && !isJoined && isOpen && (
                <>
                  <button
                    type="button"
                    disabled={actionLoading || outfieldFilled >= match.requiredOutfield}
                    onClick={() => handleRegister(PlayerType.PLAYER)}
                    className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-40 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" strokeWidth={2} />
                    <span>{actionLoading ? 'Joining...' : 'Join as player'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading || gkFilled >= match.requiredGoalkeepers}
                    onClick={() => handleRegister(PlayerType.GOALKEEPER)}
                    className="min-h-[40px] px-3.5 rounded-control border border-line-strong hover:border-ink bg-surface-elevated text-ink text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-40 transition-colors"
                  >
                    <Shield className="w-4 h-4" strokeWidth={2} />
                    <span>{gkFilled >= match.requiredGoalkeepers ? 'GK full' : 'Join as goalkeeper'}</span>
                  </button>
                </>
              )}

              {canJoinAsPlayer && isJoined && userRegistration && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="min-h-[38px] px-3 rounded-control border border-line-strong bg-surface-elevated text-xs font-medium text-ink inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-volt" strokeWidth={2.2} />
                    <span>
                      Joined on Team {userRegistration.team} (
                      {userRegistration.position === PlayerType.GOALKEEPER ? 'GK' : 'Player'})
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleLeave}
                    className="min-h-[38px] px-3.5 rounded-control border border-signal-error/45 text-signal-error hover:bg-signal-errorSoft text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                  >
                    <UserMinus className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>{actionLoading ? 'Updating...' : 'Leave match'}</span>
                  </button>
                </div>
              )}

              {!isJoined && isFull && (
                <span className="min-h-[38px] px-3.5 rounded-control border border-line bg-surface-elevated text-xs font-semibold text-ink-muted inline-flex items-center">
                  Match full
                </span>
              )}

              {!user && isOpen && (
                <Link
                  href="/login"
                  className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center transition-colors"
                >
                  Sign in to join
                </Link>
              )}

              {isOwnerOrganizer && match.isAiRecorded && (
                <button
                  type="button"
                  onClick={() => setSimOpen(true)}
                  className="min-h-[40px] px-4 rounded-control bg-signal-rec text-white text-xs font-semibold inline-flex items-center gap-2"
                >
                  <Radio className="w-4 h-4" strokeWidth={2} />
                  <span>Process AI Camera results</span>
                </button>
              )}

              {isOwnerOrganizer && !match.isAiRecorded && (
                <button
                  type="button"
                  onClick={() => setManualOpen(true)}
                  className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <ClipboardEdit className="w-4 h-4" strokeWidth={2} />
                  <span>Enter manual results</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Specific Conflict Alert (R5 + Spec 2.5) */}
        {conflictError && (
          <div
            role="alert"
            className="p-4 rounded-control bg-signal-errorSoft border border-signal-error/40 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm min-w-0">
              <AlertTriangle className="w-5 h-5 text-signal-error shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <div className="font-semibold text-signal-error">Registration conflict</div>
                <p className="text-ink mt-0.5">{conflictError.message}</p>
              </div>
            </div>
            {conflictError.conflictingMatch && (
              <Link
                href={`/matches/${conflictError.conflictingMatch.id}`}
                className="min-h-[36px] px-3.5 rounded-control border border-signal-error/45 bg-surface text-xs font-semibold text-ink hover:border-signal-error inline-flex items-center shrink-0 transition-colors"
              >
                View {conflictError.conflictingMatch.title}
              </Link>
            )}
          </div>
        )}
      </section>

      {/* On Completed matches, lead with Event Timeline (R10/R11) and keep Pitch Lineup collapsible so report stays calm */}
      {match.status === MatchStatus.COMPLETED && match.result ? (
        <>
          <MatchEventTimeline result={match.result} />

          <section className="rounded-card border border-line bg-surface overflow-hidden">
            <button
              type="button"
              aria-expanded={completedLineupOpen}
              onClick={() => setCompletedLineupOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-elevated/50 transition-colors"
            >
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                Match pitch lineup
              </h2>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-ink-muted tabular-nums">
                  {match.registrations.length} players
                </span>
                <ChevronDown
                  className={cn(
                    'w-4 h-4 text-ink-muted transition-transform duration-150',
                    completedLineupOpen && 'rotate-180 text-ink'
                  )}
                  strokeWidth={2}
                />
              </div>
            </button>
            {completedLineupOpen && (
              <div className="border-t border-line">
                <PitchLineup
                  match={match}
                  currentUserId={user?.id}
                  canTapToJoin={false}
                  actionLoading={false}
                  onJoinSpot={() => {}}
                />
              </div>
            )}
          </section>
        </>
      ) : (
        <PitchLineup
          match={match}
          currentUserId={user?.id}
          canTapToJoin={canJoinAsPlayer && !isJoined}
          actionLoading={actionLoading}
          onJoinSpot={(position, team) => handleRegister(position, team)}
        />
      )}

      {/* Merged Single Text Block: Match Overview + Pitch Regulations (Section 2.3) */}
      <section className="rounded-card border border-line bg-surface p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
          Match details and rules
        </h2>
        <div className="space-y-4 max-w-[72ch]">
          <p className="text-sm text-ink-secondary leading-relaxed">{match.description}</p>
          <div className="pt-4 border-t border-line">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Pitch regulations
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">{match.regulations}</p>
          </div>
        </div>
      </section>

      {/* Companion Squad List (Full Names + Open Spot Summary) */}
      <section className="grid md:grid-cols-2 gap-5">
        {(['A', 'B'] as const).map((side) => {
          const squad = side === 'A' ? teamA : teamB;
          const sideOpen = Math.max(0, match.teamSize - squad.length);
          return (
            <div key={side} className="p-5 rounded-card border border-line bg-surface">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-line">
                <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink">
                  Team {side}
                </h2>
                <span className="text-xs font-medium tabular-nums text-ink-muted">
                  {squad.length}/{match.teamSize} filled
                  {sideOpen > 0 ? `, ${sideOpen} open` : ''}
                </span>
              </div>

              {squad.length === 0 ? (
                <p className="text-sm text-ink-muted py-3">
                  No players on Team {side} yet. Tap an open spot on the pitch above to join.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {squad.map((reg) => {
                    const isSelf = reg.playerId === user?.id;
                    return (
                      <li
                        key={reg.playerId}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <Link
                          href={`/players/${reg.playerId}`}
                          className="flex items-center gap-3 min-w-0 hover:text-volt transition-colors"
                        >
                          <span
                            className={cn(
                              'w-7 h-7 rounded-full font-display text-sm font-bold italic tabular-nums flex items-center justify-center shrink-0',
                              side === 'A'
                                ? 'bg-primary text-primary-ink'
                                : 'bg-surface-elevated border border-line-strong text-ink'
                            )}
                          >
                            {padKitNumber(reg.kitNumber)}
                          </span>
                          <span className="text-sm font-medium text-ink truncate">
                            {reg.playerName}
                          </span>
                          {isSelf && (
                            <span className="text-xs font-medium text-volt shrink-0">You</span>
                          )}
                        </Link>
                        <span className="text-xs text-ink-muted shrink-0">
                          {reg.position === PlayerType.GOALKEEPER ? 'Goalkeeper' : 'Player'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <ManualResultModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        match={match}
        players={allPlayers}
        onSaved={(updated) => {
          setMatch(updated);
          pushToast('Match results recorded', 'success', 'Scores and player statistics updated.');
        }}
      />

      <AICameraSimulatorModal
        open={simOpen}
        onClose={() => setSimOpen(false)}
        matchId={match.id}
        matchTitle={match.title}
        players={allPlayers}
        onProcessed={(res) => {
          pushToast(
            'AI Camera results processed',
            'success',
            `Full Time ${res.scoreA}-${res.scoreB}${res.potm ? `, POTM: ${res.potm.name}` : ''}`
          );
          loadData();
        }}
      />
    </div>
  );
}
