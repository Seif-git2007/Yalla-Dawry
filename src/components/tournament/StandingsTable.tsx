'use client';

import React, { useId } from 'react';
import { StandingRow } from '@/domain/types';
import { cn } from '@/lib/utils';

interface StandingsTableProps {
  standings: StandingRow[];
  caption?: string;
}

export function StandingsTable({
  standings,
  caption = 'Tournament Standings',
}: StandingsTableProps) {
  const captionId = useId();

  if (standings.length === 0) {
    return (
      <div className="p-6 rounded-card border border-line bg-surface text-sm text-ink-muted text-center">
        Standings will appear once teams and matches are active.
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="scoreboard-table-wrapper"
    >
      <table className="scoreboard-table">
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-12 text-center">#</th>
            <th scope="col" className="min-w-[180px]">Team</th>
            <th scope="col" className="text-right">P</th>
            <th scope="col" className="text-right">W</th>
            <th scope="col" className="text-right">D</th>
            <th scope="col" className="text-right">L</th>
            <th scope="col" className="text-right">GF</th>
            <th scope="col" className="text-right">GA</th>
            <th scope="col" className="text-right">GD</th>
            <th scope="col" className="text-right text-ink">Pts</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row, idx) => (
            <tr
              key={row.teamId}
              className={cn(idx === 0 && 'bg-surface-elevated/60')}
            >
              <td
                className={cn(
                  'text-center text-xs font-bold',
                  idx === 0 ? 'text-volt' : 'text-ink-muted'
                )}
              >
                {idx + 1}
              </td>
              <th
                scope="row"
                className={cn(idx === 0 && '!bg-surface-elevated')}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'w-1 h-4 rounded-full shrink-0',
                      idx === 0
                        ? 'bg-volt'
                        : idx === 1
                        ? 'bg-ink-secondary/60'
                        : 'bg-transparent'
                    )}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-[3px] bg-surface-elevated border border-line text-ink-muted">
                    {row.shortCode}
                  </span>
                  <span className="text-sm font-semibold text-ink">{row.teamName}</span>
                </div>
              </th>
              <td className="text-right text-sm text-ink-secondary">{row.played}</td>
              <td className="text-right text-sm text-ink">{row.won}</td>
              <td className="text-right text-sm text-ink-muted">{row.drawn}</td>
              <td className="text-right text-sm text-ink-muted">{row.lost}</td>
              <td className="text-right text-sm text-ink-secondary">{row.goalsFor}</td>
              <td className="text-right text-sm text-ink-secondary">{row.goalsAgainst}</td>
              <td className="text-right text-sm font-medium text-ink">
                {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
              </td>
              <td
                className={cn(
                  'text-right font-display text-xl font-bold',
                  idx === 0 ? 'text-volt' : 'text-ink'
                )}
              >
                {row.points}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
