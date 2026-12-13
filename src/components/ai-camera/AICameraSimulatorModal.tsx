'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Radio, Trash2, Zap } from 'lucide-react';
import { AICameraIncomingEvent, UserAccount } from '@/domain/types';
import { DialogModal } from '../ui/DialogModal';

type SafePlayer = Omit<UserAccount, 'password'>;

interface AICameraSimulatorModalProps {
  open: boolean;
  onClose: () => void;
  matchId: string;
  matchTitle: string;
  tournamentId?: string;
  teamALabel?: string;
  teamBLabel?: string;
  players: SafePlayer[];
  onProcessed: (result: { scoreA: number; scoreB: number; potm?: { name: string } }) => void;
}

export function AICameraSimulatorModal({
  open,
  onClose,
  matchId,
  matchTitle,
  tournamentId,
  teamALabel = 'Team A',
  teamBLabel = 'Team B',
  players,
  onProcessed,
}: AICameraSimulatorModalProps) {
  const [cameraId, setCameraId] = useState('CAM-CAIRO-NORTH-04');
  const [events, setEvents] = useState<AICameraIncomingEvent[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || players.length === 0) return;
    const outfield = players.filter((p) => p.playerProfile?.playerType === 'PLAYER');
    const gks = players.filter((p) => p.playerProfile?.playerType === 'GOALKEEPER');
    const p1 = outfield[0]?.id ?? players[0]?.id;
    const p2 = outfield[1]?.id ?? players[0]?.id;
    const p3 = outfield[2]?.id ?? p1;
    const gk1 = gks[0]?.id ?? p1;

    // Preload a realistic 2-1 AI Camera event timeline
    setEvents([
      { type: 'GOAL', minute: 14, team: 'A', playerId: p1, assistPlayerId: p3 !== p1 ? p3 : undefined },
      { type: 'SAVE', minute: 31, team: 'A', playerId: gk1 },
      { type: 'GOAL', minute: 48, team: 'B', playerId: p2 },
      { type: 'GOAL', minute: 76, team: 'A', playerId: p1, assistPlayerId: p3 !== p1 ? p3 : undefined },
    ]);
    setError('');
  }, [open, players, matchId]);

  const scoreA = events.filter((e) => e.type === 'GOAL' && e.team === 'A').length;
  const scoreB = events.filter((e) => e.type === 'GOAL' && e.team === 'B').length;

  const addEvent = () => {
    const defaultPlayer = players[0]?.id ?? '';
    setEvents((prev) => [
      ...prev,
      { type: 'GOAL', minute: 82, team: 'A', playerId: defaultPlayer },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/ai-camera/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId,
          tournamentId,
          cameraSystemId: cameraId,
          recordedAt: new Date().toISOString(),
          events,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'AI Camera feed rejected.');
        return;
      }
      onProcessed(data);
      onClose();
    } catch {
      setError('Could not reach the AI Camera adapter endpoint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogModal
      open={open}
      onClose={onClose}
      title="AI Camera Match Events"
      subtitle={matchTitle}
      maxWidthClass="w-[min(95vw,660px)]"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Live Scoreboard Preview */}
        <div className="p-4 rounded-board bg-surface-elevated border border-line-strong flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-rec">
              <Radio className="w-3.5 h-3.5" />
              Camera Feed Ready
            </div>
            <div className="text-xs text-ink-muted mt-1">
              Updates match score, player stats, POTM, and tournament standings.
            </div>
          </div>
          <div className="font-display text-3xl font-black tabular-nums text-ink">
            {teamALabel} <span className="text-volt">{scoreA}</span> -{' '}
            <span className="text-volt">{scoreB}</span> {teamBLabel}
          </div>
        </div>

        <div>
          <label htmlFor="cam-id" className="block text-xs font-medium text-ink-muted mb-1.5">
            Camera Feed ID
          </label>
          <input
            id="cam-id"
            value={cameraId}
            onChange={(e) => setCameraId(e.target.value)}
            required
            className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
          />
        </div>

        {/* Recorded Events List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              Detected Match Events ({events.length})
            </span>
            <button
              type="button"
              onClick={addEvent}
              className="min-h-[36px] px-3 rounded-control border border-line-strong hover:border-volt text-xs font-semibold text-ink inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add event
            </button>
          </div>

          {events.map((ev, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-control bg-surface-elevated border border-line"
            >
              <select
                aria-label="Event type"
                value={ev.type}
                onChange={(e) =>
                  setEvents((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, type: e.target.value as 'GOAL' | 'SAVE' } : item
                    )
                  )
                }
                className="col-span-3 min-h-[40px] px-2 rounded-control bg-surface border border-line-strong text-xs font-semibold text-ink"
              >
                <option value="GOAL">Goal</option>
                <option value="SAVE">GK Save</option>
              </select>

              <select
                aria-label="Team"
                value={ev.team}
                onChange={(e) =>
                  setEvents((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, team: e.target.value as 'A' | 'B' } : item
                    )
                  )
                }
                className="col-span-2 min-h-[40px] px-2 rounded-control bg-surface border border-line-strong text-xs text-ink"
              >
                <option value="A">{teamALabel.slice(0, 8)}</option>
                <option value="B">{teamBLabel.slice(0, 8)}</option>
              </select>

              <select
                aria-label="Player"
                value={ev.playerId}
                onChange={(e) =>
                  setEvents((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, playerId: e.target.value } : item
                    )
                  )
                }
                className="col-span-4 min-h-[40px] px-2 rounded-control bg-surface border border-line-strong text-xs text-ink"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.playerProfile?.kitNumber} {p.fullName}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={1}
                max={120}
                aria-label="Minute"
                value={ev.minute}
                onChange={(e) =>
                  setEvents((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, minute: Number(e.target.value) } : item
                    )
                  )
                }
                className="col-span-2 min-h-[40px] px-2 rounded-control bg-surface border border-line-strong text-xs tabular-nums text-ink"
              />

              <button
                type="button"
                aria-label="Remove event"
                onClick={() => setEvents((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 min-h-[40px] inline-flex items-center justify-center rounded-control text-ink-muted hover:text-signal-error"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-control bg-signal-errorSoft border border-signal-error/40 text-sm text-signal-error">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-control border border-line-strong text-sm font-semibold text-ink-secondary hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 rounded-control bg-volt hover:bg-volt-hover text-volt-ink text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Zap className="w-4 h-4" strokeWidth={2.2} />
            {submitting ? 'Processing feed...' : 'Process AI Camera Data'}
          </button>
        </div>
      </form>
    </DialogModal>
  );
}
