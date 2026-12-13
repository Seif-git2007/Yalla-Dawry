'use client';

import React, { useRef } from 'react';
import { Award, Calendar, MapPin, Radio } from 'lucide-react';
import { TournamentMatch } from '@/domain/types';
import { cn, formatMatchDate } from '@/lib/utils';

interface KnockoutBracketProps {
  matches: TournamentMatch[];
  canSimulateAI?: boolean;
  onSimulateMatch?: (match: TournamentMatch) => void;
}

export function KnockoutBracket({
  matches,
  canSimulateAI = false,
  onSimulateMatch,
}: KnockoutBracketProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const roundRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const roundsMap = new Map<number, TournamentMatch[]>();
  for (const m of matches) {
    const arr = roundsMap.get(m.round) ?? [];
    arr.push(m);
    roundsMap.set(m.round, arr);
  }
  const roundNumbers = Array.from(roundsMap.keys()).sort((a, b) => a - b);

  if (roundNumbers.length === 0) {
    return (
      <div className="p-8 rounded-card border border-line bg-surface text-center text-sm text-ink-muted">
        Bracket fixtures will appear once teams are scheduled.
      </div>
    );
  }

  const getRoundHeading = (roundNum: number) => {
    const last = roundNumbers[roundNumbers.length - 1];
    if (roundNum === last) return 'Final';
    if (roundNum === last - 1) return 'Semifinals';
    if (roundNum === last - 2) return 'Quarterfinals';
    return `Round ${roundNum}`;
  };

  // Identify current active round (first round with an uncompleted match, else final)
  const activeRound =
    roundNumbers.find((r) =>
      (roundsMap.get(r) ?? []).some((m) => m.status !== 'COMPLETED')
    ) ?? roundNumbers[roundNumbers.length - 1];

  const scrollToRound = (roundNum: number) => {
    const el = roundRefs.current[roundNum];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  };

  return (
    <div className="space-y-3">
      {/* Mobile / narrow quick round jump strip (R13: current round easy to reach) */}
      {roundNumbers.length > 1 && (
        <div className="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar">
          {roundNumbers.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => scrollToRound(r)}
              className={cn(
                'min-h-[34px] px-3 rounded-control border text-xs font-semibold whitespace-nowrap transition-colors',
                r === activeRound
                  ? 'border-primary bg-primary text-primary-ink'
                  : 'border-line bg-surface text-ink-secondary'
              )}
            >
              {getRoundHeading(r)}
            </button>
          ))}
        </div>
      )}

      {/* Horizontal Bracket Canvas with Connector Lines (R13 Challonge pattern) */}
      <div
        ref={scrollRef}
        className="overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
      >
        <div className="flex items-stretch min-w-max">
          {roundNumbers.map((roundNum, rIdx) => {
            const roundMatches = (roundsMap.get(roundNum) ?? []).sort(
              (a, b) => a.matchOrder - b.matchOrder
            );
            const heading = getRoundHeading(roundNum);
            const hasNextRound = rIdx < roundNumbers.length - 1;
            const isCurrentRound = roundNum === activeRound;

            return (
              <div
                key={roundNum}
                ref={(el) => {
                  roundRefs.current[roundNum] = el;
                }}
                className="snap-start flex items-stretch"
              >
                {/* Round Column */}
                <div className="w-[290px] sm:w-[310px] flex flex-col">
                  <div className="flex items-center justify-between pb-2.5 mb-4 border-b border-line">
                    <h3
                      className={cn(
                        'font-display text-lg font-bold uppercase tracking-wide',
                        isCurrentRound ? 'text-volt' : 'text-ink'
                      )}
                    >
                      {heading}
                    </h3>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {roundMatches.length}{' '}
                      {roundMatches.length === 1 ? 'match' : 'matches'}
                    </span>
                  </div>

                  <div className="flex-1 flex flex-col justify-around gap-5">
                    {roundMatches.map((m) => {
                      const isDone = m.status === 'COMPLETED';
                      const aWon = isDone && m.winnerTeamId === m.teamAId;
                      const bWon = isDone && m.winnerTeamId === m.teamBId;
                      const canTrigger =
                        canSimulateAI &&
                        m.status === 'SCHEDULED' &&
                        Boolean(m.teamAId) &&
                        Boolean(m.teamBId);

                      return (
                        <div
                          key={m.id}
                          className={cn(
                            'rounded-control border bg-surface overflow-hidden transition-colors',
                            isDone ? 'border-line-strong' : 'border-line'
                          )}
                        >
                          {/* Top Fixture Strip */}
                          <div className="px-3 py-1.5 bg-surface-elevated border-b border-line flex items-center justify-between text-[11px] text-ink-muted">
                            <span className="font-medium text-ink-secondary">
                              {m.roundLabel}
                            </span>
                            <span className="tabular-nums inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" strokeWidth={2} />
                              <span>
                                {formatMatchDate(m.date)}, {m.startTime}
                              </span>
                            </span>
                          </div>

                          {/* Team A & Team B Rows */}
                          <div className="divide-y divide-line">
                            <div
                              className={cn(
                                'px-3.5 py-2.5 flex items-center justify-between gap-2',
                                aWon && 'bg-surface-elevated/60'
                              )}
                            >
                              <span
                                className={cn(
                                  'text-sm truncate',
                                  aWon
                                    ? 'font-bold text-ink'
                                    : isDone
                                    ? 'font-medium text-ink-muted'
                                    : m.teamAId
                                    ? 'font-semibold text-ink'
                                    : 'text-ink-muted italic'
                                )}
                              >
                                {m.teamAName}
                              </span>
                              <span
                                className={cn(
                                  'font-display text-xl font-bold tabular-nums leading-none',
                                  aWon ? 'text-volt' : 'text-ink-muted'
                                )}
                              >
                                {isDone ? m.scoreA : '-'}
                              </span>
                            </div>

                            <div
                              className={cn(
                                'px-3.5 py-2.5 flex items-center justify-between gap-2',
                                bWon && 'bg-surface-elevated/60'
                              )}
                            >
                              <span
                                className={cn(
                                  'text-sm truncate',
                                  bWon
                                    ? 'font-bold text-ink'
                                    : isDone
                                    ? 'font-medium text-ink-muted'
                                    : m.teamBId
                                    ? 'font-semibold text-ink'
                                    : 'text-ink-muted italic'
                                )}
                              >
                                {m.teamBName}
                              </span>
                              <span
                                className={cn(
                                  'font-display text-xl font-bold tabular-nums leading-none',
                                  bWon ? 'text-volt' : 'text-ink-muted'
                                )}
                              >
                                {isDone ? m.scoreB : '-'}
                              </span>
                            </div>
                          </div>

                          {/* Location & POTM Footer */}
                          <div className="px-3 py-2 bg-surface-elevated/45 border-t border-line flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" strokeWidth={2} />
                              <span className="truncate">{m.location}</span>
                            </span>
                            {m.potmPlayerName && (
                              <span className="inline-flex items-center gap-1 text-volt font-semibold shrink-0">
                                <Award className="w-3 h-3" strokeWidth={2} />
                                <span>{m.potmPlayerName}</span>
                              </span>
                            )}
                          </div>

                          {canTrigger && onSimulateMatch && (
                            <button
                              type="button"
                              onClick={() => onSimulateMatch(m)}
                              className="w-full min-h-[38px] px-3 py-2 bg-signal-recSoft hover:bg-signal-rec text-signal-rec hover:text-white text-xs font-semibold border-t border-signal-rec/30 inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Radio className="w-3.5 h-3.5" strokeWidth={2} />
                              <span>Process AI Camera feed</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Structural Bracket Connector Lines between rounds */}
                {hasNextRound && (
                  <div
                    aria-hidden="true"
                    className="w-10 pt-10 flex flex-col justify-around"
                  >
                    {Array.from({ length: Math.max(1, Math.ceil(roundMatches.length / 2)) }).map(
                      (_, pairIdx) => (
                        <div
                          key={pairIdx}
                          className="relative flex-1 flex items-center"
                        >
                          <div className="w-1/2 h-1/2 border-y border-r border-line-strong rounded-r-[4px]" />
                          <div className="w-1/2 border-t border-line-strong" />
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
