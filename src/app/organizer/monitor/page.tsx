'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Ban,
  ClipboardCheck,
  Edit3,
  Radio,
  Trophy,
} from 'lucide-react';
import { MatchStatus, UserRole } from '@/domain/enums';
import { MatchEntity, TournamentEntity, TournamentMatch, UserAccount } from '@/domain/types';
import { formatMatchDate } from '@/lib/utils';
import { AICameraSimulatorModal } from '@/components/ai-camera/AICameraSimulatorModal';
import { DialogModal } from '@/components/ui/DialogModal';
import { AIRecordingBadge, MatchStatusChip } from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafeUser = Omit<UserAccount, 'password'>;

export default function OrganizerMonitorPage() {
  const { user, isVerifiedRole, pushToast, refreshSession } = useApp();
  const [matches, setMatches] = useState<MatchEntity[]>([]);
  const [tournaments, setTournaments] = useState<TournamentEntity[]>([]);
  const [players, setPlayers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [aiTarget, setAiTarget] = useState<{
    matchId: string;
    title: string;
    tournamentId?: string;
    teamA?: string;
    teamB?: string;
  } | null>(null);

  const [manualMatch, setManualMatch] = useState<MatchEntity | null>(null);
  const [scoreA, setScoreA] = useState(3);
  const [scoreB, setScoreB] = useState(2);
  const [scorerId, setScorerId] = useState('');
  const [assisterId, setAssisterId] = useState('');
  const [gkSaverId, setGkSaverId] = useState('');

  const [editMatch, setEditMatch] = useState<MatchEntity | null>(null);
  const [editLocation, setEditLocation] = useState('');
  const [editTime, setEditTime] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [mRes, tRes, uRes] = await Promise.all([
        fetch('/api/matches', { cache: 'no-store' }),
        fetch('/api/tournaments', { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);
      const [mData, tData, uData] = await Promise.all([mRes.json(), tRes.json(), uRes.json()]);
      setMatches(mData.matches ?? []);
      setTournaments(tData.tournaments ?? []);
      const pList = (uData.users ?? []).filter(
        (u: SafeUser) => u.role === UserRole.PLAYER && u.playerProfile
      );
      setPlayers(pList);
      if (pList[0] && !scorerId) setScorerId(pList[0].id);
      if (pList[1] && !assisterId) setAssisterId(pList[1].id);
      const gk = pList.find((p: SafeUser) => p.playerProfile?.playerType === 'GOALKEEPER');
      if (gk && !gkSaverId) setGkSaverId(gk.id);
    } finally {
      setLoading(false);
    }
  }, [scorerId, assisterId, gkSaverId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!isVerifiedRole(UserRole.ORGANIZER) || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold">Organizer Access Required</h1>
      </div>
    );
  }

  const myMatches = matches.filter((m) => m.organizerId === user.id);
  const myTournaments = tournaments.filter((t) => t.organizerId === user.id);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualMatch) return;
    const events = [];
    for (let i = 0; i < scoreA; i++) {
      events.push({
        type: 'GOAL',
        minute: 15 + i * 18,
        team: 'A',
        playerId: scorerId,
        assistPlayerId: assisterId !== scorerId ? assisterId : undefined,
      });
    }
    for (let i = 0; i < scoreB; i++) {
      events.push({
        type: 'GOAL',
        minute: 22 + i * 20,
        team: 'B',
        playerId: assisterId || scorerId,
      });
    }
    if (gkSaverId) {
      events.push({ type: 'SAVE', minute: 41, team: 'A', playerId: gkSaverId });
      events.push({ type: 'SAVE', minute: 67, team: 'A', playerId: gkSaverId });
    }

    const res = await fetch(`/api/matches/${manualMatch.id}/results/manual`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scoreA, scoreB, events }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast('Submission failed', 'error', data.error);
      return;
    }
    setManualMatch(null);
    pushToast('Manual results recorded', 'success', 'Player stats & Organizer match count updated.');
    await Promise.all([loadAll(), refreshSession()]);
  };

  const handleCancelMatch = async (matchId: string) => {
    const res = await fetch(`/api/matches/${matchId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CANCEL' }),
    });
    if (res.ok) {
      pushToast('Match cancelled', 'info', 'All registered players have been notified.');
      await loadAll();
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMatch) return;
    const res = await fetch(`/api/matches/${editMatch.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'EDIT',
        patch: { location: editLocation, startTime: editTime },
      }),
    });
    if (res.ok) {
      setEditMatch(null);
      pushToast('Match updated', 'success', 'Registered players notified of the schedule change.');
      await loadAll();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="pb-5 border-b border-line">
        <h1 className="font-display text-4xl font-bold text-ink">
          Monitor & Results
        </h1>
      </div>

      {/* Matches Management Table */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-ink">
          Standalone Matches ({myMatches.length})
        </h2>

        {loading ? (
          <div className="h-44 rounded-control bg-surface animate-pulse border border-line" />
        ) : (
          <div className="space-y-3">
            {myMatches.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-control border border-line bg-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <MatchStatusChip status={m.status} />
                    <AIRecordingBadge recorded={m.isAiRecorded} />
                    <span className="text-xs text-ink-muted tabular-nums">
                      {formatMatchDate(m.date)}, {m.startTime} ({m.registrations.length}/{m.totalSpots})
                    </span>
                  </div>
                  <Link
                    href={`/matches/${m.id}`}
                    className="font-display text-2xl font-bold text-ink hover:text-volt block"
                  >
                    {m.title}
                  </Link>
                  <div className="text-xs text-ink-muted">{m.location}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {m.status !== MatchStatus.COMPLETED && m.status !== MatchStatus.CANCELLED && (
                    <>
                      {m.isAiRecorded ? (
                        <button
                          type="button"
                          onClick={() => setAiTarget({ matchId: m.id, title: m.title })}
                          className="min-h-[38px] px-4 rounded-control bg-signal-rec text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          Process AI Camera
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setManualMatch(m)}
                          className="min-h-[38px] px-4 rounded-control bg-volt text-volt-ink text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Enter Manual Result
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditMatch(m);
                          setEditLocation(m.location);
                          setEditTime(m.startTime);
                        }}
                        className="min-h-[40px] px-3 rounded-control border border-line-strong text-xs font-semibold text-ink hover:border-volt inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelMatch(m.id)}
                        className="min-h-[40px] px-3 rounded-control border border-signal-error/45 text-signal-error hover:bg-signal-errorSoft text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </>
                  )}
                  {m.status === MatchStatus.COMPLETED && m.result && (
                    <span className="font-display text-xl font-black tabular-nums text-volt">
                      FT {m.result.scoreA} - {m.result.scoreB}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tournament Fixtures Ready for AI Camera Processing */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-volt" />
          <h2 className="font-display text-2xl font-bold text-ink">
            Active Tournament Fixtures (AI Camera)
          </h2>
        </div>

        <div className="space-y-3">
          {myTournaments.flatMap((t) =>
            t.matches
              .filter((m: TournamentMatch) => m.status === 'SCHEDULED' && m.teamAId && m.teamBId)
              .map((m: TournamentMatch) => (
                <div
                  key={m.id}
                  className="p-4 rounded-control border border-line bg-surface flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-semibold text-volt">
                      {t.name} ({m.roundLabel})
                    </div>
                    <div className="font-display text-2xl font-bold text-ink">
                      {m.teamAName} vs {m.teamBName}
                    </div>
                    <div className="text-xs text-ink-muted tabular-nums">
                      {formatMatchDate(m.date)}, {m.startTime} at {m.location}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAiTarget({
                        matchId: m.id,
                        tournamentId: t.id,
                        title: `${t.name} (${m.roundLabel})`,
                        teamA: m.teamAName,
                        teamB: m.teamBName,
                      })
                    }
                    className="min-h-[40px] px-4 rounded-control bg-signal-rec text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    Process AI Camera Feed
                  </button>
                </div>
              ))
          )}
        </div>
      </section>

      {/* Manual Result Modal */}
      <DialogModal
        open={Boolean(manualMatch)}
        onClose={() => setManualMatch(null)}
        title="Submit Manual Match Results"
        subtitle={manualMatch?.title}
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="man-a" className="block text-xs font-medium text-ink-muted mb-1">
                Team A Score
              </label>
              <input
                id="man-a"
                type="number"
                min={0}
                max={20}
                value={scoreA}
                onChange={(e) => setScoreA(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-lg font-bold tabular-nums text-ink"
              />
            </div>
            <div>
              <label htmlFor="man-b" className="block text-xs font-medium text-ink-muted mb-1">
                Team B Score
              </label>
              <input
                id="man-b"
                type="number"
                min={0}
                max={20}
                value={scoreB}
                onChange={(e) => setScoreB(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-lg font-bold tabular-nums text-ink"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="man-sc" className="block text-xs font-medium text-ink-muted mb-1">
                Primary Scorer
              </label>
              <select
                id="man-sc"
                value={scorerId}
                onChange={(e) => setScorerId(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-control bg-surface-elevated border border-line-strong text-xs text-ink"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="man-as" className="block text-xs font-medium text-ink-muted mb-1">
                Key Assist
              </label>
              <select
                id="man-as"
                value={assisterId}
                onChange={(e) => setAssisterId(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-control bg-surface-elevated border border-line-strong text-xs text-ink"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="man-gk" className="block text-xs font-medium text-ink-muted mb-1">
                GK Saves Credit
              </label>
              <select
                id="man-gk"
                value={gkSaverId}
                onChange={(e) => setGkSaverId(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-control bg-surface-elevated border border-line-strong text-xs text-ink"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setManualMatch(null)}
              className="min-h-[42px] px-4 rounded-control border border-line-strong text-sm font-semibold text-ink-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-pill bg-volt text-volt-ink text-sm font-bold"
            >
              Save Official Result
            </button>
          </div>
        </form>
      </DialogModal>

      {/* Edit Match Modal */}
      <DialogModal
        open={Boolean(editMatch)}
        onClose={() => setEditMatch(null)}
        title="Edit Match Details"
        subtitle="All registered players will receive an automatic update notification."
      >
        <form onSubmit={handleEditSave} className="space-y-4">
          <div>
            <label htmlFor="ed-loc" className="block text-xs font-medium text-ink-muted mb-1">
              Pitch Location
            </label>
            <input
              id="ed-loc"
              required
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="ed-time" className="block text-xs font-medium text-ink-muted mb-1">
              Kick-Off Time
            </label>
            <input
              id="ed-time"
              type="time"
              required
              value={editTime}
              onChange={(e) => setEditTime(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setEditMatch(null)}
              className="min-h-[42px] px-4 rounded-control border border-line-strong text-sm font-semibold text-ink-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-pill bg-volt text-volt-ink text-sm font-bold"
            >
              Update & Notify Players
            </button>
          </div>
        </form>
      </DialogModal>

      {/* AI Camera Simulator Modal */}
      {aiTarget && (
        <AICameraSimulatorModal
          open={Boolean(aiTarget)}
          onClose={() => setAiTarget(null)}
          matchId={aiTarget.matchId}
          tournamentId={aiTarget.tournamentId}
          matchTitle={aiTarget.title}
          teamALabel={aiTarget.teamA}
          teamBLabel={aiTarget.teamB}
          players={players}
          onProcessed={async (res) => {
            pushToast(
              'AI Camera data processed',
              'success',
              `Score ${res.scoreA}-${res.scoreB} recorded. Player stats & standings updated.`
            );
            await Promise.all([loadAll(), refreshSession()]);
          }}
        />
      )}
    </div>
  );
}
