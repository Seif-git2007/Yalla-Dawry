'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Calendar,
  Check,
  Lock,
  MapPin,
  Medal,
  Radio,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  SKILL_LEVEL_LABEL,
  SKILL_LEVEL_ORDER,
  TOURNAMENT_FORMAT_LABEL,
  TournamentFormat,
  TournamentStatus,
  UserRole,
} from '@/domain/enums';
import { TournamentEntity, TournamentMatch, UserAccount } from '@/domain/types';
import { cn, formatCurrency, formatMatchDate, padKitNumber } from '@/lib/utils';
import { KnockoutBracket } from '@/components/tournament/KnockoutBracket';
import { StandingsTable } from '@/components/tournament/StandingsTable';
import { AICameraSimulatorModal } from '@/components/ai-camera/AICameraSimulatorModal';
import { DialogModal } from '@/components/ui/DialogModal';
import {
  AIRecordingBadge,
  SkillTierBadge,
  TournamentStatusChip,
} from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafeUser = Omit<UserAccount, 'password'>;
type HubTab = 'overview' | 'fixtures' | 'teams' | 'rules';

export default function TournamentDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, isVerifiedRole, pushToast } = useApp();

  const [tournament, setTournament] = useState<TournamentEntity | null>(null);
  const [players, setPlayers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<HubTab>('overview');

  // Registration modal
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [customTeamName, setCustomTeamName] = useState('');
  const [regError, setRegError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  // AI Camera Simulator modal for tournament fixtures
  const [simMatch, setSimMatch] = useState<TournamentMatch | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [tRes, uRes] = await Promise.all([
        fetch(`/api/tournaments/${params.id}`, { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);
      if (tRes.ok) {
        const tData = await tRes.json();
        setTournament(tData.tournament);
        if (tData.tournament?.teams?.[0] && !selectedTeamId) {
          setSelectedTeamId(tData.tournament.teams[0].id);
        }
      }
      if (uRes.ok) {
        const uData = await uRes.json();
        setPlayers(
          (uData.users ?? []).filter(
            (u: SafeUser) => u.role === UserRole.PLAYER && u.playerProfile
          )
        );
      }
    } finally {
      setLoading(false);
    }
  }, [params.id, selectedTeamId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Group fixtures by round label for clean chronological scanning
  const fixturesByRound = useMemo(() => {
    if (!tournament) return [];
    const groups: Array<{ round: string; matches: TournamentMatch[] }> = [];
    for (const m of tournament.matches) {
      const existing = groups.find((g) => g.round === m.roundLabel);
      if (existing) existing.matches.push(m);
      else groups.push({ round: m.roundLabel, matches: [m] });
    }
    return groups;
  }, [tournament]);

  const handleTeamRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    setRegSubmitting(true);
    setRegError('');
    try {
      const res = await fetch(`/api/tournaments/${tournament.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: selectedTeamId,
          customTeamName: customTeamName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error || 'Registration failed.');
        return;
      }
      setTournament(data.tournament);
      setRegModalOpen(false);
      setCustomTeamName('');
      pushToast(
        'Registered for tournament',
        'success',
        'You have been locked into your selected team.'
      );
    } finally {
      setRegSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="h-5 w-36 rounded bg-surface-elevated animate-pulse" />
        <div className="h-56 rounded-card bg-surface border border-line animate-pulse" />
        <div className="h-72 rounded-card bg-surface border border-line animate-pulse" />
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase text-ink">
          Tournament not found
        </h1>
        <Link href="/tournaments" className="text-sm font-semibold text-volt hover:underline">
          Back to tournaments
        </Link>
      </div>
    );
  }

  const isPlayer = isVerifiedRole(UserRole.PLAYER);
  const isOwnerOrganizer =
    isVerifiedRole(UserRole.ORGANIZER) && user?.id === tournament.organizerId;
  const userTeam = user
    ? tournament.teams.find((tm) => tm.playerIds.includes(user.id))
    : undefined;
  const isPrevious = tournament.status === TournamentStatus.COMPLETED;

  // Skill gate check BEFORE showing join action (Section 2.8)
  const playerSkill = user?.playerProfile?.skillLevel;
  const meetsSkillGate =
    playerSkill !== undefined &&
    SKILL_LEVEL_ORDER[playerSkill] >= SKILL_LEVEL_ORDER[tournament.requiredSkillLevel];

  const openTeams = tournament.teams.filter(
    (tm) => tm.playerIds.length < tournament.playersPerTeam
  );
  const hasOpenSpots = openTeams.length > 0;

  const openModalForTeam = (teamId?: string) => {
    setRegError('');
    if (teamId) setSelectedTeamId(teamId);
    else if (openTeams[0]) setSelectedTeamId(openTeams[0].id);
    setRegModalOpen(true);
  };

  const tabs: Array<{ key: HubTab; label: string; count?: number }> = [
    {
      key: 'overview',
      label:
        tournament.format === TournamentFormat.KNOCKOUT
          ? 'Bracket'
          : isPrevious
          ? 'Final standings'
          : 'Standings',
    },
    { key: 'fixtures', label: 'Fixtures and results', count: tournament.matches.length },
    { key: 'teams', label: 'Teams', count: tournament.teams.length },
    { key: 'rules', label: 'Rules' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/tournaments"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        <span>Back to tournaments</span>
      </Link>

      {/* Public Tournament Hub Header (R12 Tournify pattern) */}
      <section className="rounded-card border border-line bg-surface p-5 sm:p-7 space-y-5">
        {/* Top Metadata & Sponsor Attribution */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <TournamentStatusChip status={tournament.status} />
            <AIRecordingBadge recorded={tournament.isAiRecorded} />
            <span className="font-medium text-ink-secondary">
              {TOURNAMENT_FORMAT_LABEL[tournament.format]}
            </span>
            <SkillTierBadge level={tournament.requiredSkillLevel} tiny />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
            <span>
              Sponsored by <strong className="text-ink font-semibold">{tournament.sponsorName}</strong>
            </span>
            <span className="text-ink-muted">
              Host: <strong className="text-ink-secondary font-medium">{tournament.organizerName}</strong>
            </span>
          </div>
        </div>

        {/* Title, Logistics & Prize Pool */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-tight">
              {tournament.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-ink-secondary tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-ink-muted" strokeWidth={2} />
                <span>
                  {formatMatchDate(tournament.startDate)} to {formatMatchDate(tournament.endDate)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-ink-muted" strokeWidth={2} />
                <span>
                  {tournament.maxTeams} teams, {tournament.playersPerTeam} players per team
                </span>
              </span>
            </div>
          </div>

          {/* Prize & Registration Action */}
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="px-4 py-2.5 rounded-control bg-surface-elevated border border-line text-right">
              <div className="text-[11px] text-ink-muted">Prize pool</div>
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-volt leading-tight">
                {formatCurrency(tournament.prizeAmount, tournament.currency)}
              </div>
            </div>

            {!isPrevious && isPlayer && (
              userTeam ? (
                <div className="min-h-[42px] px-3.5 rounded-control border border-line-strong bg-surface-elevated text-xs font-medium text-ink inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-volt" strokeWidth={2.2} />
                  <span>Registered: {userTeam.name}</span>
                </div>
              ) : !meetsSkillGate ? (
                <div className="px-3.5 py-2 rounded-control border border-signal-warning/35 bg-signal-warningSoft text-xs text-ink flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-signal-warning shrink-0" strokeWidth={2} />
                  <span>
                    Requires {SKILL_LEVEL_LABEL[tournament.requiredSkillLevel]}+ (you are{' '}
                    {playerSkill ? SKILL_LEVEL_LABEL[playerSkill] : 'Unranked'})
                  </span>
                </div>
              ) : hasOpenSpots ? (
                <button
                  type="button"
                  onClick={() => openModalForTeam()}
                  className="min-h-[42px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <UserPlus className="w-4 h-4" strokeWidth={2} />
                  <span>Join a team</span>
                </button>
              ) : (
                <span className="min-h-[40px] px-3.5 rounded-control border border-line bg-surface-elevated text-xs font-medium text-ink-muted inline-flex items-center">
                  Rosters full
                </span>
              )
            )}

            {!isPrevious && !user && hasOpenSpots && (
              <Link
                href="/login"
                className="min-h-[42px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center transition-colors"
              >
                Sign in to register
              </Link>
            )}
          </div>
        </div>

        {/* Previous / Completed Tournament: Winner FIRST, then Runner-up (Section 2.10) */}
        {isPrevious && tournament.winnerTeamName && (
          <div className="grid sm:grid-cols-2 gap-4 pt-5 border-t border-line">
            <div className="p-4 rounded-control bg-surface-elevated border border-volt/40 flex items-center gap-3.5">
              <Trophy className="w-7 h-7 text-volt shrink-0" strokeWidth={2} />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-volt">
                  Tournament winner
                </div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight mt-0.5">
                  {tournament.winnerTeamName}
                </div>
              </div>
            </div>

            {tournament.runnerUpTeamName && (
              <div className="p-4 rounded-control bg-surface-elevated border border-line flex items-center gap-3.5">
                <Medal className="w-7 h-7 text-ink-muted shrink-0" strokeWidth={2} />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Runner-up
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight mt-0.5">
                    {tournament.runnerUpTeamName}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Clean Underline Hub Tabs */}
      <div className="border-b border-line overflow-x-auto no-scrollbar">
        <div
          role="tablist"
          aria-label="Tournament sections"
          className="flex items-center gap-6 min-w-max"
        >
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className={cn(
                  'relative pb-3 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors',
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary'
                )}
              >
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={cn(
                      'text-xs tabular-nums',
                      active ? 'text-volt font-semibold' : 'text-ink-muted'
                    )}
                  >
                    {t.count}
                  </span>
                )}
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

      {/* Tab 1: Bracket or Standings */}
      {activeTab === 'overview' && (
        <section>
          {tournament.format === TournamentFormat.KNOCKOUT ? (
            <KnockoutBracket
              matches={tournament.matches}
              canSimulateAI={isOwnerOrganizer}
              onSimulateMatch={(m) => setSimMatch(m)}
            />
          ) : (
            <StandingsTable
              standings={tournament.standings}
              caption={`${tournament.name} Standings`}
            />
          )}
        </section>
      )}

      {/* Tab 2: Fixtures & Results grouped cleanly by round */}
      {activeTab === 'fixtures' && (
        <section className="space-y-6">
          {fixturesByRound.map((group) => (
            <div key={group.round} className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted px-1">
                {group.round}
              </h2>
              <div className="rounded-card border border-line bg-surface divide-y divide-line overflow-hidden">
                {group.matches.map((m) => {
                  const isDone = m.status === 'COMPLETED';
                  const canSim =
                    isOwnerOrganizer &&
                    m.status === 'SCHEDULED' &&
                    Boolean(m.teamAId) &&
                    Boolean(m.teamBId);

                  return (
                    <div
                      key={m.id}
                      className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-display text-2xl font-bold text-ink tabular-nums flex flex-wrap items-center gap-x-2.5">
                          <span
                            className={cn(
                              isDone && m.winnerTeamId === m.teamAId
                                ? 'text-ink'
                                : isDone
                                ? 'text-ink-muted'
                                : 'text-ink'
                            )}
                          >
                            {m.teamAName}
                          </span>
                          <span className={cn('text-xl', isDone ? 'text-volt' : 'text-ink-muted')}>
                            {isDone ? `${m.scoreA} - ${m.scoreB}` : 'vs'}
                          </span>
                          <span
                            className={cn(
                              isDone && m.winnerTeamId === m.teamBId
                                ? 'text-ink'
                                : isDone
                                ? 'text-ink-muted'
                                : 'text-ink'
                            )}
                          >
                            {m.teamBName}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" strokeWidth={2} />
                            <span>
                              {formatMatchDate(m.date)}, {m.startTime} ({m.durationMinutes} min)
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" strokeWidth={2} />
                            <span>{m.location}</span>
                          </span>
                          {m.potmPlayerName && (
                            <span className="inline-flex items-center gap-1 text-volt font-medium">
                              <Award className="w-3.5 h-3.5" strokeWidth={2} />
                              <span>POTM: {m.potmPlayerName}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isDone ? (
                          <span className="px-2 py-0.5 rounded-[3px] border border-line bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                            Full time
                          </span>
                        ) : canSim ? (
                          <button
                            type="button"
                            onClick={() => setSimMatch(m)}
                            className="min-h-[36px] px-3.5 rounded-control bg-signal-rec text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Radio className="w-3.5 h-3.5" strokeWidth={2} />
                            <span>Process AI Camera</span>
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 rounded-[3px] border border-line-strong bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                            Scheduled
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Tab 3: Teams & Direct Squad Registration (R7 Rondo pattern) */}
      {activeTab === 'teams' && (
        <section className="grid sm:grid-cols-2 gap-4">
          {tournament.teams.map((tm) => {
            const isFull = tm.playerIds.length >= tournament.playersPerTeam;
            const isUserInThisTeam = Boolean(user && tm.playerIds.includes(user.id));

            return (
              <div
                key={tm.id}
                className="p-5 rounded-card border border-line bg-surface flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-line">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-0.5 rounded-[3px] bg-surface-elevated border border-line font-mono text-xs font-semibold text-ink-secondary">
                        {tm.shortCode}
                      </span>
                      <h3 className="font-display text-2xl font-bold text-ink truncate">
                        {tm.name}
                      </h3>
                    </div>
                    <span className="text-xs font-medium tabular-nums text-ink-muted shrink-0">
                      {tm.playerIds.length}/{tournament.playersPerTeam}
                    </span>
                  </div>

                  {tm.playerIds.length === 0 ? (
                    <p className="text-xs text-ink-muted py-2">
                      Open roster. Eligible players can claim this squad.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {tm.playerIds.map((pid) => {
                        const p = players.find((pl) => pl.id === pid);
                        return (
                          <li
                            key={pid}
                            className="py-2 text-sm flex items-center justify-between gap-2"
                          >
                            <Link
                              href={`/players/${pid}`}
                              className="font-medium text-ink hover:text-volt transition-colors flex items-center gap-2 min-w-0"
                            >
                              {p?.playerProfile && (
                                <span className="text-xs text-ink-muted tabular-nums">
                                  #{padKitNumber(p.playerProfile.kitNumber)}
                                </span>
                              )}
                              <span className="truncate">{p ? p.fullName : pid}</span>
                            </Link>
                            {p?.playerProfile && (
                              <SkillTierBadge level={p.playerProfile.skillLevel} tiny />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {!isPrevious && isPlayer && !userTeam && !isFull && (
                  <div className="pt-3 border-t border-line">
                    {meetsSkillGate ? (
                      <button
                        type="button"
                        onClick={() => openModalForTeam(tm.id)}
                        className="w-full min-h-[38px] rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors"
                      >
                        Join {tm.name}
                      </button>
                    ) : (
                      <div className="text-xs text-ink-muted flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-signal-warning shrink-0" strokeWidth={2} />
                        <span>
                          Requires {SKILL_LEVEL_LABEL[tournament.requiredSkillLevel]}+ skill level
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {isUserInThisTeam && (
                  <div className="pt-3 border-t border-line text-xs font-medium text-volt inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                    <span>Your registered team</span>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Tab 4: Rules & Registration Info (Cleanly separated so header stays calm) */}
      {activeTab === 'rules' && (
        <section className="rounded-card border border-line bg-surface p-5 sm:p-6 space-y-5 max-w-3xl">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
              Overview
            </h2>
            <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
              {tournament.description}
            </p>
          </div>
          <div className="pt-4 border-t border-line">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Rules and regulations
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">{tournament.rules}</p>
          </div>
          <div className="pt-4 border-t border-line">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Registration requirements
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {tournament.registrationRequirements}
            </p>
          </div>
        </section>
      )}

      {/* Tournament Registration Modal */}
      <DialogModal
        open={regModalOpen}
        onClose={() => setRegModalOpen(false)}
        title="Join tournament squad"
        subtitle={`Minimum skill: ${SKILL_LEVEL_LABEL[tournament.requiredSkillLevel]} (one team per tournament)`}
      >
        <form onSubmit={handleTeamRegister} className="space-y-5">
          {user?.playerProfile && (
            <div className="p-3.5 rounded-control bg-surface-elevated border border-line flex items-center justify-between text-xs">
              <span className="text-ink-muted">Your skill level</span>
              <SkillTierBadge level={user.playerProfile.skillLevel} tiny />
            </div>
          )}

          <div>
            <label
              htmlFor="t-team-select"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Select team
            </label>
            <select
              id="t-team-select"
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            >
              {tournament.teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.name} ({tm.playerIds.length}/{tournament.playersPerTeam} players)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="t-team-name"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Custom team name (optional if squad is empty)
            </label>
            <input
              id="t-team-name"
              value={customTeamName}
              onChange={(e) => setCustomTeamName(e.target.value)}
              placeholder="e.g. Zamalek Storm FC"
              className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>

          {regError && (
            <div
              role="alert"
              className="p-3.5 rounded-control bg-signal-errorSoft border border-signal-error/45 text-sm text-signal-error flex items-start gap-2"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={2} />
              <span>{regError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() => setRegModalOpen(false)}
              className="min-h-[40px] px-4 rounded-control border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={regSubmitting}
              className="min-h-[40px] px-5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold disabled:opacity-50"
            >
              {regSubmitting ? 'Registering...' : 'Confirm registration'}
            </button>
          </div>
        </form>
      </DialogModal>

      {/* AI Camera Simulator for Tournament Matches */}
      {simMatch && (
        <AICameraSimulatorModal
          open={Boolean(simMatch)}
          onClose={() => setSimMatch(null)}
          matchId={simMatch.id}
          tournamentId={tournament.id}
          matchTitle={`${tournament.name} (${simMatch.roundLabel})`}
          teamALabel={simMatch.teamAName}
          teamBLabel={simMatch.teamBName}
          players={players}
          onProcessed={(res) => {
            pushToast(
              'Tournament fixture updated',
              'success',
              `${simMatch.teamAName} ${res.scoreA}-${res.scoreB} ${simMatch.teamBName}. Bracket & standings updated.`
            );
            loadData();
          }}
        />
      )}
    </div>
  );
}
