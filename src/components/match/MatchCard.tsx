'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, MapPin } from 'lucide-react';
import { MatchStatus, PlayerType } from '@/domain/enums';
import { MatchEntity } from '@/domain/types';
import { cn, formatMatchDate } from '@/lib/utils';
import { AIRecordingBadge, MatchStatusChip } from '../ui/StatusChip';

interface MatchCardProps {
  match: MatchEntity;
  currentUserId?: string;
  actionSlot?: React.ReactNode;
  isPreview?: boolean;
}

/**
 * Calm, decluttered MatchCard: shows only the essentials at a glance
 * (when, where, size, spots left, AI camera), keeping full roster & rules on the details page.
 */
export function MatchCard({
  match,
  currentUserId,
  actionSlot,
  isPreview = false,
}: MatchCardProps) {
  const gkFilled = match.registrations.filter((r) => r.position === PlayerType.GOALKEEPER).length;
  const spotsLeft = match.totalSpots - match.registrations.length;
  const isJoined = Boolean(
    currentUserId && match.registrations.some((r) => r.playerId === currentUserId)
  );

  return (
    <article
      className={cn(
        'rounded-card border bg-surface p-5 flex flex-col justify-between gap-5 transition-colors',
        isJoined ? 'border-line-strong' : 'border-line hover:border-line-strong'
      )}
    >
      <div className="space-y-3">
        {/* Quiet top metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-ink tabular-nums">{match.teamSize}-a-side</span>
            {match.isAiRecorded && <AIRecordingBadge recorded />}
            {isJoined && <span className="text-volt font-medium">Joined</span>}
          </div>
          <MatchStatusChip status={match.status} />
        </div>

        {/* Title */}
        <div>
          {isPreview ? (
            <h3 className="font-display text-2xl font-bold tracking-wide text-ink">
              {match.title || 'Untitled Match'}
            </h3>
          ) : (
            <Link
              href={`/matches/${match.id}`}
              className="font-display text-2xl font-bold tracking-wide text-ink hover:text-volt transition-colors block"
            >
              {match.title}
            </Link>
          )}

          <div className="mt-2 space-y-1 text-sm text-ink-secondary">
            <div className="flex items-center gap-2 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-ink-muted shrink-0" strokeWidth={2} />
              <span>
                {formatMatchDate(match.date)}, {match.startTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-ink-muted shrink-0" strokeWidth={2} />
              <span className="truncate">{match.location}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Footer: single line of capacity or score + action */}
      <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
        {match.status === MatchStatus.COMPLETED && match.result ? (
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="font-display text-2xl font-bold text-volt leading-none">
              {match.result.scoreA} - {match.result.scoreB}
            </span>
            <span className="text-xs text-ink-muted">Full Time</span>
          </div>
        ) : (
          <div className="text-xs text-ink-secondary tabular-nums space-x-3">
            <span className="font-semibold text-ink">
              {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
            </span>
            <span className="text-ink-muted">GK {gkFilled}/2</span>
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {!isPreview && (
            <Link
              href={`/matches/${match.id}`}
              className="min-h-[36px] px-3 rounded-control border border-line hover:border-line-strong text-xs font-medium text-ink-secondary hover:text-ink transition-colors inline-flex items-center"
            >
              Details
            </Link>
          )}
          {actionSlot}
        </div>
      </div>
    </article>
  );
}
