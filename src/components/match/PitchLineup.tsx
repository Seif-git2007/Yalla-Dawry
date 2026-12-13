'use client';

import React from 'react';
import Link from 'next/link';
import { Plus, Shield } from 'lucide-react';
import { MatchStatus, PlayerType, TeamSize } from '@/domain/enums';
import { MatchEntity, MatchRegistration } from '@/domain/types';
import { cn, padKitNumber } from '@/lib/utils';

interface PitchLineupProps {
  match: MatchEntity;
  currentUserId?: string;
  canTapToJoin: boolean;
  actionLoading: boolean;
  onJoinSpot: (position: PlayerType, team: 'A' | 'B') => void;
}

interface SlotCoord {
  /** Horizontal pitch coords (0..100 for Team A on left half 0..50; mirrored for Team B on 50..100) */
  hx: number;
  hy: number;
  /** Vertical pitch coords (0..100 for Team A on top half 0..50; mirrored for Team B on 50..100) */
  vx: number;
  vy: number;
  position: PlayerType;
}

/**
 * Balanced tactical coordinates for Team A (left half in horizontal view, top half in vertical view).
 * Team B mirrors across the halfway line (x -> 100 - x horizontally; y -> 100 - y vertically).
 * Every size includes exactly 1 Goalkeeper slot + (teamSize - 1) Outfield slots.
 */
const FORMATIONS: Record<TeamSize, SlotCoord[]> = {
  5: [
    { hx: 7, hy: 50, vx: 50, vy: 7, position: PlayerType.GOALKEEPER },
    { hx: 20, hy: 50, vx: 50, vy: 20, position: PlayerType.PLAYER },
    { hx: 31, hy: 22, vx: 22, vy: 31, position: PlayerType.PLAYER },
    { hx: 31, hy: 78, vx: 78, vy: 31, position: PlayerType.PLAYER },
    { hx: 42, hy: 50, vx: 50, vy: 42, position: PlayerType.PLAYER },
  ],
  6: [
    { hx: 7, hy: 50, vx: 50, vy: 7, position: PlayerType.GOALKEEPER },
    { hx: 20, hy: 30, vx: 30, vy: 20, position: PlayerType.PLAYER },
    { hx: 20, hy: 70, vx: 70, vy: 20, position: PlayerType.PLAYER },
    { hx: 33, hy: 24, vx: 24, vy: 33, position: PlayerType.PLAYER },
    { hx: 33, hy: 76, vx: 76, vy: 33, position: PlayerType.PLAYER },
    { hx: 43, hy: 50, vx: 50, vy: 43, position: PlayerType.PLAYER },
  ],
  7: [
    { hx: 7, hy: 50, vx: 50, vy: 7, position: PlayerType.GOALKEEPER },
    { hx: 19, hy: 30, vx: 30, vy: 19, position: PlayerType.PLAYER },
    { hx: 19, hy: 70, vx: 70, vy: 19, position: PlayerType.PLAYER },
    { hx: 31, hy: 18, vx: 18, vy: 31, position: PlayerType.PLAYER },
    { hx: 31, hy: 50, vx: 50, vy: 31, position: PlayerType.PLAYER },
    { hx: 31, hy: 82, vx: 82, vy: 31, position: PlayerType.PLAYER },
    { hx: 43, hy: 50, vx: 50, vy: 43, position: PlayerType.PLAYER },
  ],
  8: [
    { hx: 7, hy: 50, vx: 50, vy: 7, position: PlayerType.GOALKEEPER },
    { hx: 19, hy: 20, vx: 20, vy: 19, position: PlayerType.PLAYER },
    { hx: 19, hy: 50, vx: 50, vy: 19, position: PlayerType.PLAYER },
    { hx: 19, hy: 80, vx: 80, vy: 19, position: PlayerType.PLAYER },
    { hx: 32, hy: 20, vx: 20, vy: 32, position: PlayerType.PLAYER },
    { hx: 32, hy: 50, vx: 50, vy: 32, position: PlayerType.PLAYER },
    { hx: 32, hy: 80, vx: 80, vy: 32, position: PlayerType.PLAYER },
    { hx: 43, hy: 50, vx: 50, vy: 43, position: PlayerType.PLAYER },
  ],
  9: [
    { hx: 7, hy: 50, vx: 50, vy: 7, position: PlayerType.GOALKEEPER },
    { hx: 18, hy: 20, vx: 20, vy: 18, position: PlayerType.PLAYER },
    { hx: 18, hy: 50, vx: 50, vy: 18, position: PlayerType.PLAYER },
    { hx: 18, hy: 80, vx: 80, vy: 18, position: PlayerType.PLAYER },
    { hx: 31, hy: 20, vx: 20, vy: 31, position: PlayerType.PLAYER },
    { hx: 31, hy: 50, vx: 50, vy: 31, position: PlayerType.PLAYER },
    { hx: 31, hy: 80, vx: 80, vy: 31, position: PlayerType.PLAYER },
    { hx: 43, hy: 33, vx: 33, vy: 43, position: PlayerType.PLAYER },
    { hx: 43, hy: 67, vx: 67, vy: 43, position: PlayerType.PLAYER },
  ],
};

function shortPlayerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[1][0]}.`;
}

interface PlacedSlot {
  key: string;
  team: 'A' | 'B';
  position: PlayerType;
  hx: number;
  hy: number;
  vx: number;
  vy: number;
  player?: MatchRegistration;
}

function buildTeamSlots(
  team: 'A' | 'B',
  teamSize: TeamSize,
  registrations: MatchRegistration[]
): PlacedSlot[] {
  const coords = FORMATIONS[teamSize] ?? FORMATIONS[7];
  const gkReg = registrations.find(
    (r) => r.team === team && r.position === PlayerType.GOALKEEPER
  );
  const outfieldRegs = registrations.filter(
    (r) => r.team === team && r.position === PlayerType.PLAYER
  );

  let outfieldIdx = 0;
  return coords.map((slot, idx) => {
    const isGk = slot.position === PlayerType.GOALKEEPER;
    const player = isGk ? gkReg : outfieldRegs[outfieldIdx++];
    return {
      key: `${team}-${slot.position}-${idx}`,
      team,
      position: slot.position,
      hx: team === 'A' ? slot.hx : 100 - slot.hx,
      hy: team === 'A' ? slot.hy : 100 - slot.hy,
      vx: team === 'A' ? slot.vx : 100 - slot.vx,
      vy: team === 'A' ? slot.vy : 100 - slot.vy,
      player,
    };
  });
}

export function PitchLineup({
  match,
  currentUserId,
  canTapToJoin,
  actionLoading,
  onJoinSpot,
}: PitchLineupProps) {
  const teamASlots = buildTeamSlots('A', match.teamSize, match.registrations);
  const teamBSlots = buildTeamSlots('B', match.teamSize, match.registrations);
  const allSlots = [...teamASlots, ...teamBSlots];

  const teamACount = match.registrations.filter((r) => r.team === 'A').length;
  const teamBCount = match.registrations.filter((r) => r.team === 'B').length;
  const isOpenMatch = match.status === MatchStatus.OPEN;

  const renderSlotNode = (slot: PlacedSlot, orientation: 'horizontal' | 'vertical') => {
    const left = orientation === 'horizontal' ? slot.hx : slot.vx;
    const top = orientation === 'horizontal' ? slot.hy : slot.vy;
    const isGk = slot.position === PlayerType.GOALKEEPER;
    const isCurrentUser = Boolean(slot.player && slot.player.playerId === currentUserId);

    if (slot.player) {
      return (
        <div
          key={`${orientation}-${slot.key}`}
          style={{ left: `${left}%`, top: `${top}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-1"
        >
          <Link
            href={`/players/${slot.player.playerId}`}
            title={`${slot.player.playerName} (Team ${slot.team}, ${isGk ? 'Goalkeeper' : 'Player'})`}
            className={cn(
              'w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-display text-base font-black italic tabular-nums transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt',
              slot.team === 'A'
                ? 'bg-primary text-primary-ink border-2 border-primary shadow-sm'
                : 'bg-surface-elevated text-ink border-2 border-ink-secondary shadow-sm',
              isCurrentUser && 'ring-2 ring-volt ring-offset-2 ring-offset-[var(--bg-surface)]'
            )}
          >
            {padKitNumber(slot.player.kitNumber)}
          </Link>

          <span className="px-1.5 py-0.5 rounded-[4px] bg-canvas/90 border border-line text-[11px] font-medium text-ink whitespace-nowrap leading-none">
            {isGk ? `GK ${shortPlayerName(slot.player.playerName)}` : shortPlayerName(slot.player.playerName)}
          </span>
        </div>
      );
    }

    // Open spot: outlined empty circle (R6 TeamUp pattern)
    const interactive = canTapToJoin && isOpenMatch && !actionLoading;
    const label = isGk ? `Join Team ${slot.team} goalkeeper spot` : `Join Team ${slot.team} open spot`;

    return (
      <div
        key={`${orientation}-${slot.key}`}
        style={{ left: `${left}%`, top: `${top}%` }}
        className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-1"
      >
        {interactive ? (
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => onJoinSpot(slot.position, slot.team)}
            aria-label={label}
            title={label}
            className={cn(
              'group w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-dashed flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt',
              isGk
                ? 'border-ink-secondary/80 bg-surface/65 text-ink-secondary hover:border-volt hover:bg-surface hover:text-volt'
                : 'border-line-pitch bg-surface/45 text-ink-muted hover:border-volt hover:bg-surface hover:text-volt'
            )}
          >
            {isGk ? (
              <Shield className="w-4 h-4 transition-transform group-hover:scale-110" strokeWidth={2} />
            ) : (
              <Plus className="w-4 h-4 transition-transform group-hover:scale-110" strokeWidth={2.2} />
            )}
          </button>
        ) : (
          <div
            aria-label={isGk ? `Open Team ${slot.team} goalkeeper spot` : `Open Team ${slot.team} spot`}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-dashed border-line-strong bg-surface/30 flex items-center justify-center text-ink-muted/75"
          >
            {isGk ? (
              <Shield className="w-3.5 h-3.5" strokeWidth={1.8} />
            ) : (
              <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
            )}
          </div>
        )}

        <span className="px-1.5 py-0.5 rounded-[4px] bg-canvas/75 text-[10px] font-medium text-ink-muted whitespace-nowrap leading-none">
          {isGk ? 'Open GK' : interactive ? 'Tap to join' : 'Open'}
        </span>
      </div>
    );
  };

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6 space-y-4">
      {/* Header & Team Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
            Pitch lineup
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            {canTapToJoin && isOpenMatch
              ? 'Tap any outlined open circle to join that position directly.'
              : 'Tap any filled player badge to inspect their profile.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <span className="inline-flex items-center gap-2 text-ink">
            <span className="w-3 h-3 rounded-full bg-primary inline-block" aria-hidden="true" />
            <span className="font-semibold">Team A</span>
            <span className="text-ink-muted">
              {teamACount}/{match.teamSize}
            </span>
          </span>
          <span className="inline-flex items-center gap-2 text-ink">
            <span
              className="w-3 h-3 rounded-full bg-surface-elevated border-2 border-ink-secondary inline-block"
              aria-hidden="true"
            />
            <span className="font-semibold">Team B</span>
            <span className="text-ink-muted">
              {teamBCount}/{match.teamSize}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span
              className="w-3 h-3 rounded-full border border-dashed border-ink-muted inline-block"
              aria-hidden="true"
            />
            <span>Open spot</span>
          </span>
        </div>
      </div>

      {/* Desktop & Tablet Horizontal Tactical Pitch (md+) */}
      <div className="hidden md:block relative w-full h-[440px] rounded-control border border-line-strong bg-surface-elevated overflow-hidden select-none">
        {/* Crisp Neutral Architectural Pitch Markings */}
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none text-ink/15"
        >
          {/* Subtle alternating turf bands in neutral tint (no green wash) */}
          <rect x="0" y="0" width="100" height="560" fill="currentColor" opacity="0.08" />
          <rect x="200" y="0" width="100" height="560" fill="currentColor" opacity="0.08" />
          <rect x="400" y="0" width="100" height="560" fill="currentColor" opacity="0.08" />
          <rect x="600" y="0" width="100" height="560" fill="currentColor" opacity="0.08" />
          <rect x="800" y="0" width="100" height="560" fill="currentColor" opacity="0.08" />

          {/* Outer touchline */}
          <rect
            x="24"
            y="24"
            width="952"
            height="512"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          {/* Halfway line & center circle */}
          <line x1="500" y1="24" x2="500" y2="536" stroke="currentColor" strokeWidth="2" />
          <circle cx="500" cy="280" r="68" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="500" cy="280" r="4" fill="currentColor" />

          {/* Left penalty & goal area (Team A) */}
          <rect x="24" y="136" width="136" height="288" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="24" y="210" width="52" height="140" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="118" cy="280" r="3.5" fill="currentColor" />

          {/* Right penalty & goal area (Team B) */}
          <rect x="840" y="136" width="136" height="288" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="924" y="210" width="52" height="140" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="882" cy="280" r="3.5" fill="currentColor" />
        </svg>

        {/* Subtle side labels */}
        <span className="absolute top-3 left-4 text-[11px] font-semibold uppercase tracking-wider text-ink-muted pointer-events-none">
          Team A
        </span>
        <span className="absolute top-3 right-4 text-[11px] font-semibold uppercase tracking-wider text-ink-muted pointer-events-none">
          Team B
        </span>

        {allSlots.map((slot) => renderSlotNode(slot, 'horizontal'))}
      </div>

      {/* Mobile Vertical Tactical Pitch (<md) */}
      <div className="md:hidden relative w-full h-[560px] rounded-control border border-line-strong bg-surface-elevated overflow-hidden select-none">
        <svg
          viewBox="0 0 400 640"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none text-ink/15"
        >
          <rect x="0" y="0" width="400" height="80" fill="currentColor" opacity="0.08" />
          <rect x="0" y="160" width="400" height="80" fill="currentColor" opacity="0.08" />
          <rect x="0" y="320" width="400" height="80" fill="currentColor" opacity="0.08" />
          <rect x="0" y="480" width="400" height="80" fill="currentColor" opacity="0.08" />

          <rect x="16" y="16" width="368" height="608" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="16" y1="320" x2="384" y2="320" stroke="currentColor" strokeWidth="2" />
          <circle cx="200" cy="320" r="52" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="200" cy="320" r="3.5" fill="currentColor" />

          {/* Top penalty & goal area (Team A) */}
          <rect x="96" y="16" width="208" height="96" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="144" y="16" width="112" height="40" fill="none" stroke="currentColor" strokeWidth="2" />

          {/* Bottom penalty & goal area (Team B) */}
          <rect x="96" y="528" width="208" height="96" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="144" y="584" width="112" height="40" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>

        <span className="absolute top-2.5 left-3.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted pointer-events-none">
          Team A
        </span>
        <span className="absolute bottom-2.5 right-3.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted pointer-events-none">
          Team B
        </span>

        {allSlots.map((slot) => renderSlotNode(slot, 'vertical'))}
      </div>
    </section>
  );
}
