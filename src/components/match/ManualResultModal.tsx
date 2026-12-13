'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AICameraIncomingEvent, MatchEntity, UserAccount } from '@/domain/types';
import { DialogModal } from '@/components/ui/DialogModal';

type SafeUser = Omit<UserAccount, 'password'>;

interface ManualResultModalProps {
  open: boolean;
  onClose: () => void;
  match: MatchEntity;
  players: SafeUser[];
  onSaved: (updated: MatchEntity) => void;
}

export function ManualResultModal({
  open,
  onClose,
  match,
  players,
  onSaved,
}: ManualResultModalProps) {
  const registeredPlayers = match.registrations.map((r) => ({
    id: r.playerId,
    name: r.playerName,
    team: r.team,
  }));
  const selectablePlayers =
    registeredPlayers.length > 0
      ? registeredPlayers
      : players.map((p) => ({ id: p.id, name: p.fullName, team: 'A' as const }));

  const [scoreA, setScoreA] = useState(2);
  const [scoreB, setScoreB] = useState(1);
  const [events, setEvents] = useState<AICameraIncomingEvent[]>(() => {
    const first = selectablePlayers[0];
    if (!first) return [];
    return [
      {
        minute: 18,
        type: 'GOAL',
        playerId: first.id,
        team: first.team,
      },
    ];
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const addEvent = () => {
    const first = selectablePlayers[0];
    if (!first) return;
    setEvents((prev) => [
      ...prev,
      {
        minute: Math.min(90, (prev[prev.length - 1]?.minute ?? 10) + 12),
        type: 'GOAL',
        playerId: first.id,
        team: first.team,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/matches/${match.id}/results/manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scoreA: Number(scoreA),
          scoreB: Number(scoreB),
          events,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save match result.');
        return;
      }
      onSaved(data.match);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogModal
      open={open}
      onClose={onClose}
      title="Submit manual match result"
      subtitle="Enter final score, goal scorers, assists, and goalkeeper saves for this non-recorded match."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="man-score-a" className="block text-xs font-medium text-ink-muted mb-1.5">
              Team A score
            </label>
            <input
              id="man-score-a"
              type="number"
              min={0}
              max={30}
              required
              value={scoreA}
              onChange={(e) => setScoreA(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-base font-bold tabular-nums text-ink"
            />
          </div>
          <div>
            <label htmlFor="man-score-b" className="block text-xs font-medium text-ink-muted mb-1.5">
              Team B score
            </label>
            <input
              id="man-score-b"
              type="number"
              min={0}
              max={30}
              required
              value={scoreB}
              onChange={(e) => setScoreB(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-base font-bold tabular-nums text-ink"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Match events ({events.length})
            </span>
            <button
              type="button"
              onClick={addEvent}
              className="min-h-[32px] px-3 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Add event</span>
            </button>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {events.map((ev, idx) => (
              <div
                key={idx}
                className="p-3 rounded-control border border-line bg-surface-elevated grid grid-cols-2 sm:grid-cols-12 gap-2 items-center"
              >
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
                  className="sm:col-span-2 min-h-[36px] px-2 rounded-control bg-surface border border-line-strong text-xs tabular-nums text-ink"
                />

                <select
                  aria-label="Event type"
                  value={ev.type}
                  onChange={(e) =>
                    setEvents((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, type: e.target.value as 'GOAL' | 'SAVE' }
                          : item
                      )
                    )
                  }
                  className="sm:col-span-2 min-h-[36px] px-2 rounded-control bg-surface border border-line-strong text-xs text-ink"
                >
                  <option value="GOAL">Goal</option>
                  <option value="SAVE">Save</option>
                </select>

                <select
                  aria-label="Player"
                  value={ev.playerId}
                  onChange={(e) => {
                    const p = selectablePlayers.find((sp) => sp.id === e.target.value);
                    setEvents((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, playerId: e.target.value, team: p?.team ?? item.team }
                          : item
                      )
                    );
                  }}
                  className="sm:col-span-4 min-h-[36px] px-2 rounded-control bg-surface border border-line-strong text-xs text-ink"
                >
                  {selectablePlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Team {p.team})
                    </option>
                  ))}
                </select>

                {ev.type === 'GOAL' ? (
                  <select
                    aria-label="Assist player"
                    value={ev.assistPlayerId ?? ''}
                    onChange={(e) =>
                      setEvents((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, assistPlayerId: e.target.value || undefined }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-3 min-h-[36px] px-2 rounded-control bg-surface border border-line-strong text-xs text-ink"
                  >
                    <option value="">No assist</option>
                    {selectablePlayers
                      .filter((p) => p.id !== ev.playerId)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          Ast: {p.name}
                        </option>
                      ))}
                  </select>
                ) : (
                  <span className="sm:col-span-3 text-[11px] text-ink-muted px-1">
                    Goalkeeper save
                  </span>
                )}

                <button
                  type="button"
                  aria-label="Remove event"
                  onClick={() => setEvents((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 min-h-[36px] inline-flex items-center justify-center text-ink-muted hover:text-signal-error"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-control bg-signal-errorSoft border border-signal-error/40 text-xs text-signal-error"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-control border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[40px] px-5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save final result'}
          </button>
        </div>
      </form>
    </DialogModal>
  );
}
