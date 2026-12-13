'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Shield, Target, User, Video } from 'lucide-react';
import { MatchEntity } from '@/domain/types';
import { cn } from '@/lib/utils';

interface MatchEventTimelineProps {
  result: NonNullable<MatchEntity['result']>;
}

type EventFilter = 'ALL' | 'GOAL' | 'SAVE';

export function MatchEventTimeline({ result }: MatchEventTimelineProps) {
  const [filter, setFilter] = useState<EventFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sortedEvents = useMemo(
    () => [...result.events].sort((a, b) => a.minute - b.minute),
    [result.events]
  );

  const filteredEvents = useMemo(() => {
    if (filter === 'ALL') return sortedEvents;
    return sortedEvents.filter((e) => e.type === filter);
  }, [sortedEvents, filter]);

  const isAuto = result.source === 'AI_CAMERA';

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6 space-y-5">
      {/* Header + Data Source Provenance Tag (R10 Lets Ball USA) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
            Match event timeline
          </h2>
          {isAuto ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] border border-signal-rec/35 bg-signal-recSoft text-[11px] font-semibold uppercase tracking-wider text-signal-rec">
              <Video className="w-3 h-3" strokeWidth={2} />
              <span>Auto: AI Camera</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] border border-line-strong bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              <User className="w-3 h-3" strokeWidth={2} />
              <span>Manual entry</span>
            </span>
          )}
        </div>

        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter match events"
          className="inline-flex p-0.5 rounded-control border border-line bg-surface-elevated text-xs"
        >
          {([
            { id: 'ALL', label: `All (${sortedEvents.length})` },
            {
              id: 'GOAL',
              label: `Goals (${sortedEvents.filter((e) => e.type === 'GOAL').length})`,
            },
            {
              id: 'SAVE',
              label: `Saves (${sortedEvents.filter((e) => e.type === 'SAVE').length})`,
            },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                'min-h-[30px] px-3 rounded-[4px] font-medium tabular-nums transition-colors',
                filter === tab.id
                  ? 'bg-primary text-primary-ink'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Timeline Rows (R11 Veo — clickable event inspection without invented video clips) */}
      {filteredEvents.length === 0 ? (
        <p className="text-sm text-ink-muted py-3">
          No {filter === 'ALL' ? '' : filter.toLowerCase() + ' '}events recorded for this match.
        </p>
      ) : (
        <div className="relative pl-4 sm:pl-6">
          {/* Vertical Spine */}
          <div
            aria-hidden="true"
            className="absolute left-[1.6rem] sm:left-[2.1rem] top-2 bottom-2 w-px bg-line-strong"
          />

          <ul className="space-y-2.5">
            {filteredEvents.map((ev) => {
              const isSelected = selectedId === ev.id;
              const isGoal = ev.type === 'GOAL';
              const isSave = ev.type === 'SAVE';
              const isPotmPlayer = result.potmPlayerId === ev.playerId;

              return (
                <li key={ev.id} className="relative">
                  <button
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() => setSelectedId(isSelected ? null : ev.id)}
                    className={cn(
                      'w-full text-left pl-8 sm:pl-10 pr-4 py-3 rounded-control border transition-colors flex flex-wrap items-center justify-between gap-3',
                      isSelected
                        ? 'border-line-strong bg-surface-elevated'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-surface-elevated/40'
                    )}
                  >
                    {/* Minute Node on Spine */}
                    <span
                      className={cn(
                        'absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full border text-xs font-bold tabular-nums flex items-center justify-center',
                        isGoal
                          ? 'bg-surface-elevated border-volt text-volt'
                          : isSave
                          ? 'bg-surface-elevated border-line-strong text-ink'
                          : 'bg-surface border-line text-ink-secondary'
                      )}
                    >
                      {ev.minute}&apos;
                    </span>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border text-[10px] font-semibold uppercase tracking-wider',
                          isGoal
                            ? 'border-volt/40 bg-volt/10 text-volt'
                            : isSave
                            ? 'border-signal-success/35 bg-signal-successSoft text-signal-success'
                            : 'border-line-strong bg-surface-elevated text-ink-secondary'
                        )}
                      >
                        {isGoal ? (
                          <Target className="w-3 h-3" strokeWidth={2} />
                        ) : (
                          <Shield className="w-3 h-3" strokeWidth={2} />
                        )}
                        <span>{ev.type}</span>
                      </span>

                      <span className="text-sm font-semibold text-ink">{ev.playerName}</span>

                      {ev.assistPlayerName && (
                        <span className="text-xs text-ink-muted">
                          Assist: {ev.assistPlayerName}
                        </span>
                      )}

                      {isPotmPlayer && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-volt">
                          <Award className="w-3 h-3" strokeWidth={2} />
                          <span>POTM</span>
                        </span>
                      )}
                    </div>

                    <span className="text-xs font-medium text-ink-muted shrink-0">
                      Team {ev.team}
                    </span>
                  </button>

                  {isSelected && (
                    <div className="mt-1.5 ml-8 sm:ml-10 p-3.5 rounded-control bg-surface-elevated/70 border border-line flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary">
                      <div className="space-y-0.5">
                        <div>
                          Recorded at <strong className="text-ink tabular-nums">{ev.minute}&apos;</strong> for{' '}
                          <strong className="text-ink">Team {ev.team}</strong>
                        </div>
                        <div className="text-ink-muted">
                          Source:{' '}
                          {isAuto
                            ? `Automated AI Camera (${result.cameraSystemId || 'External feed'})`
                            : 'Organizer official score sheet'}
                        </div>
                      </div>
                      <Link
                        href={`/players/${ev.playerId}`}
                        className="min-h-[32px] px-3 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink inline-flex items-center transition-colors"
                      >
                        View {ev.playerName}
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
