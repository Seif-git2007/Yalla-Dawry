'use client';

import React from 'react';
import { Video } from 'lucide-react';
import {
  AccountStatus,
  MatchStatus,
  SKILL_LEVEL_LABEL,
  SKILL_LEVEL_ORDER,
  SkillLevel,
  SponsorshipStatus,
  TournamentStatus,
} from '@/domain/enums';
import { cn } from '@/lib/utils';

export function AIRecordingBadge({ recorded }: { recorded: boolean }) {
  if (recorded) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-rec">
        <Video className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
        <span>AI Camera</span>
      </span>
    );
  }
  return <span className="text-xs text-ink-muted">Manual</span>;
}

export function SponsorshipStatusChip({ status }: { status: SponsorshipStatus }) {
  if (status === SponsorshipStatus.ACCEPTED) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-success/35 bg-signal-successSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-success">
        Accepted
      </span>
    );
  }
  if (status === SponsorshipStatus.REJECTED) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-error/35 bg-signal-errorSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-error">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-warning/35 bg-signal-warningSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-warning">
      Pending
    </span>
  );
}

export function AccountStatusChip({ status }: { status: AccountStatus }) {
  if (status === AccountStatus.VERIFIED) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-success/35 bg-signal-successSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-success">
        Verified
      </span>
    );
  }
  if (status === AccountStatus.REJECTED) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-error/35 bg-signal-errorSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-error">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-warning/35 bg-signal-warningSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-warning">
      Pending
    </span>
  );
}

export function TournamentStatusChip({ status }: { status: TournamentStatus }) {
  if (status === TournamentStatus.ONGOING) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-volt/45 bg-volt/10 text-[11px] font-semibold uppercase tracking-wider leading-none text-volt">
        Ongoing
      </span>
    );
  }
  if (status === TournamentStatus.COMPLETED) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-line bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider leading-none text-ink-muted">
        Previous
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-line-strong bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider leading-none text-ink">
      Upcoming
    </span>
  );
}

export function MatchStatusChip({ status }: { status: MatchStatus }) {
  if (status === MatchStatus.OPEN) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-success/35 bg-signal-successSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-success">
        Open
      </span>
    );
  }
  if (status === MatchStatus.FULL) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-warning/35 bg-signal-warningSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-warning">
        Full
      </span>
    );
  }
  if (status === MatchStatus.CANCELLED) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-signal-error/35 bg-signal-errorSoft text-[11px] font-semibold uppercase tracking-wider leading-none text-signal-error">
        Cancelled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] border border-line bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider leading-none text-ink-muted">
      Full time
    </span>
  );
}

/** Neutral stepped tier badges — zero green clutter */
export function SkillTierBadge({
  level,
  compact = false,
  tiny = false,
}: {
  level: SkillLevel;
  compact?: boolean;
  tiny?: boolean;
}) {
  const bars = SKILL_LEVEL_ORDER[level] + 1;
  const toneClass: Record<SkillLevel, string> = {
    [SkillLevel.BEGINNER]: 'text-ink-muted border-line bg-transparent',
    [SkillLevel.AMATEUR]: 'text-ink-secondary border-line bg-surface-elevated',
    [SkillLevel.INTERMEDIATE]: 'text-ink-secondary border-line-strong bg-surface-muted/80',
    [SkillLevel.PROFESSIONAL]: tiny
      ? 'text-ink border-line-strong bg-surface-elevated'
      : 'text-primary-ink border-primary bg-primary',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[4px] border font-medium leading-none',
        tiny
          ? 'gap-1 px-1.5 py-0.5 text-[10px]'
          : compact
          ? 'gap-1.5 px-2 py-0.5 text-[11px]'
          : 'gap-1.5 px-2.5 py-1 text-xs',
        toneClass[level]
      )}
    >
      <span
        className={cn('inline-flex items-end gap-[1.5px]', tiny ? 'h-2' : 'h-2.5')}
        aria-hidden="true"
      >
        {[1, 2, 3, 4].map((idx) => (
          <span
            key={idx}
            className={cn(
              'w-[2px] rounded-[1px]',
              tiny
                ? idx === 1
                  ? 'h-[3px]'
                  : idx === 2
                  ? 'h-[5px]'
                  : idx === 3
                  ? 'h-[6.5px]'
                  : 'h-2'
                : idx === 1
                ? 'h-1'
                : idx === 2
                ? 'h-1.5'
                : idx === 3
                ? 'h-2'
                : 'h-2.5',
              idx <= bars ? 'bg-current opacity-100' : 'bg-current opacity-20'
            )}
          />
        ))}
      </span>
      <span>{SKILL_LEVEL_LABEL[level]}</span>
    </span>
  );
}
