'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  Lock,
  Trophy,
  Video,
  Wand2,
} from 'lucide-react';
import {
  SkillLevel,
  SponsorshipStatus,
  TournamentFormat,
  UserRole,
} from '@/domain/enums';
import { SponsorshipRequest } from '@/domain/types';
import { cn, formatCurrency } from '@/lib/utils';
import { useApp } from '@/components/providers/AppProvider';

interface FormatOption {
  format: TournamentFormat;
  label: string;
  summary: string;
  supportedTeamCounts: number[];
}

interface ScheduleSlot {
  date: string;
  startTime: string;
  durationMinutes: number;
  location: string;
}

function calcMatchCount(format: TournamentFormat, teams: number): number {
  if (format === TournamentFormat.KNOCKOUT) return Math.max(0, teams - 1);
  if (format === TournamentFormat.ROUND_ROBIN) return (teams * (teams - 1)) / 2;
  return teams * (teams - 1);
}

function getFixtureLabel(format: TournamentFormat, index: number, totalTeams: number): string {
  if (format === TournamentFormat.KNOCKOUT) {
    const total = Math.max(1, totalTeams - 1);
    if (index === total - 1) return 'Final';
    if (total === 3) return `Semifinal ${index + 1}`;
    if (total === 7) {
      if (index < 4) return `Quarterfinal ${index + 1}`;
      return `Semifinal ${index - 3}`;
    }
  }
  return `Match #${index + 1}`;
}

function validateScheduleRow(
  slot: ScheduleSlot,
  startDate: string,
  endDate: string
): string[] {
  const issues: string[] = [];
  if (!slot.date) {
    issues.push('Date required');
  } else if (startDate && endDate && (slot.date < startDate || slot.date > endDate)) {
    issues.push('Outside dates');
  }
  if (!slot.startTime) {
    issues.push('Time required');
  }
  if (!slot.durationMinutes || Number.isNaN(slot.durationMinutes) || slot.durationMinutes < 30 || slot.durationMinutes > 180) {
    issues.push('Duration 30-180m');
  }
  if (!slot.location.trim()) {
    issues.push('Location required');
  }
  return issues;
}

/** Small architectural SVG structure diagram for the selected format (R13 & R14) */
function FormatStructureDiagram({
  format,
  teamCount,
  matchCount,
}: {
  format: TournamentFormat;
  teamCount: number;
  matchCount: number;
}) {
  if (format === TournamentFormat.KNOCKOUT) {
    const isEight = teamCount >= 8;
    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
        <svg
          viewBox="0 0 280 96"
          className="w-full max-w-[280px] h-24 text-ink"
          aria-label={`Knockout bracket diagram for ${teamCount} teams`}
        >
          {isEight ? (
            <>
              {/* 4 Quarterfinals */}
              {[8, 30, 52, 74].map((y, i) => (
                <rect
                  key={i}
                  x="8"
                  y={y}
                  width="54"
                  height="14"
                  rx="2"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
              ))}
              {/* QF -> SF connectors */}
              <path
                d="M62 15 H78 V37 H62 M78 26 H96 M62 59 H78 V81 H62 M78 70 H96"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="1.5"
              />
              {/* 2 Semifinals */}
              {[19, 63].map((y, i) => (
                <rect
                  key={i}
                  x="96"
                  y={y}
                  width="58"
                  height="14"
                  rx="2"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.5"
                  strokeWidth="1.5"
                />
              ))}
              {/* SF -> Final connector */}
              <path
                d="M154 26 H174 V70 H154 M174 48 H194"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              {/* Final */}
              <rect
                x="194"
                y="38"
                width="76"
                height="20"
                rx="3"
                fill="none"
                stroke="var(--accent-volt)"
                strokeWidth="1.8"
              />
              <text
                x="232"
                y="52"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="var(--accent-volt)"
              >
                FINAL
              </text>
            </>
          ) : (
            <>
              {/* 2 Semifinals */}
              {[16, 62].map((y, i) => (
                <g key={i}>
                  <rect
                    x="18"
                    y={y}
                    width="82"
                    height="18"
                    rx="3"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />
                  <text
                    x="59"
                    y={y + 12}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="600"
                    fill="currentColor"
                    opacity="0.75"
                  >
                    SEMI {i + 1}
                  </text>
                </g>
              ))}
              <path
                d="M100 25 H132 V71 H100 M132 48 H162"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <rect
                x="162"
                y="36"
                width="98"
                height="24"
                rx="3"
                fill="none"
                stroke="var(--accent-volt)"
                strokeWidth="1.8"
              />
              <text
                x="211"
                y="52"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="var(--accent-volt)"
              >
                FINAL
              </text>
            </>
          )}
        </svg>

        <div className="text-xs space-y-1.5 sm:text-right tabular-nums">
          <div className="font-semibold text-ink">
            {teamCount} teams, {matchCount} elimination matches
          </div>
          <div className="text-ink-muted">
            {isEight ? '4 Quarterfinals, 2 Semifinals, 1 Final' : '2 Semifinals, 1 Final'}
          </div>
          <div className="text-ink-muted">Single elimination, automatic round progression</div>
        </div>
      </div>
    );
  }

  const isLeague = format === TournamentFormat.LEAGUE;
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
      <svg
        viewBox="0 0 280 96"
        className="w-full max-w-[280px] h-24 text-ink"
        aria-label={`${isLeague ? 'League' : 'Round-robin'} structure diagram`}
      >
        {/* Left: Connected team nodes */}
        <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.2">
          <line x1="36" y1="22" x2="96" y2="22" />
          <line x1="36" y1="74" x2="96" y2="74" />
          <line x1="36" y1="22" x2="36" y2="74" />
          <line x1="96" y1="22" x2="96" y2="74" />
          <line x1="36" y1="22" x2="96" y2="74" />
          <line x1="96" y1="22" x2="36" y2="74" />
        </g>
        {[
          [36, 22, 'T1'],
          [96, 22, 'T2'],
          [36, 74, 'T3'],
          [96, 74, 'T4'],
        ].map(([cx, cy, lbl]) => (
          <g key={String(lbl)}>
            <circle
              cx={Number(cx)}
              cy={Number(cy)}
              r="11"
              fill="var(--bg-surface)"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeWidth="1.5"
            />
            <text
              x={Number(cx)}
              y={Number(cy) + 3.5}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="currentColor"
            >
              {lbl}
            </text>
          </g>
        ))}

        {/* Arrow to Standings Table */}
        <path
          d="M120 48 H144 M139 43 L145 48 L139 53"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />

        {/* Mini Standings Table */}
        <rect
          x="154"
          y="16"
          width="114"
          height="64"
          rx="3"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <line x1="154" y1="32" x2="268" y2="32" stroke="var(--accent-volt)" strokeWidth="1.5" />
        <line x1="154" y1="48" x2="268" y2="48" stroke="currentColor" strokeOpacity="0.18" />
        <line x1="154" y1="64" x2="268" y2="64" stroke="currentColor" strokeOpacity="0.18" />
        <text x="164" y="27" fontSize="8.5" fontWeight="700" fill="var(--accent-volt)">
          1ST  PTS
        </text>
        <text x="164" y="43" fontSize="8" fill="currentColor" opacity="0.65">
          2ND  RUNNER-UP
        </text>
        <text x="164" y="59" fontSize="8" fill="currentColor" opacity="0.45">
          3RD  TABLE
        </text>
      </svg>

      <div className="text-xs space-y-1.5 sm:text-right tabular-nums">
        <div className="font-semibold text-ink">
          {teamCount} teams, {matchCount} total fixtures
        </div>
        <div className="text-ink-muted">
          {isLeague
            ? 'Double fixture cycle (every team plays twice)'
            : 'Single fixture cycle (every team plays once)'}
        </div>
        <div className="text-ink-muted">
          Tiebreakers: 1. Points, 2. Goal difference, 3. Goals scored
        </div>
      </div>
    </div>
  );
}

function CreateTournamentInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isVerifiedRole, pushToast } = useApp();

  const [acceptedRequests, setAcceptedRequests] = useState<SponsorshipRequest[]>([]);
  const [formats, setFormats] = useState<FormatOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [sponsorshipId, setSponsorshipId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<TournamentFormat>(TournamentFormat.KNOCKOUT);
  const [requiredSkillLevel, setRequiredSkillLevel] = useState<SkillLevel>(SkillLevel.INTERMEDIATE);
  const [maxTeams, setMaxTeams] = useState(4);
  const [playersPerTeam, setPlayersPerTeam] = useState(7);
  const [startDate, setStartDate] = useState('2027-01-05');
  const [endDate, setEndDate] = useState('2027-01-25');
  const [rules, setRules] = useState(
    'Intermediate or Professional skill level required. 25-minute halves. AI camera recording mandatory.'
  );
  const [teamNames, setTeamNames] = useState<string[]>([
    'Maadi Lions FC',
    'Heliopolis Stars',
    'New Cairo United',
    'Zamalek 7s',
  ]);
  const [squadNamesOpen, setSquadNamesOpen] = useState(false);
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/sponsorships', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/tournaments', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([sData, tData]) => {
        const eligible = (sData.requests ?? []).filter(
          (r: SponsorshipRequest) =>
            r.organizerId === user?.id &&
            r.status === SponsorshipStatus.ACCEPTED &&
            !r.linkedTournamentId
        );
        setAcceptedRequests(eligible);
        const engineFormats: FormatOption[] = tData.formats ?? [];
        setFormats(engineFormats);
        if (engineFormats[0]) {
          setFormat(engineFormats[0].format);
          setMaxTeams(engineFormats[0].supportedTeamCounts[0] ?? 4);
        }

        const paramId = searchParams.get('sponsorshipId');
        const initial =
          eligible.find((r: SponsorshipRequest) => r.id === paramId) ?? eligible[0];
        if (initial) {
          setSponsorshipId(initial.id);
          setName(initial.proposedTitle);
          setDescription(initial.notes);
        }
      })
      .finally(() => setLoading(false));
  }, [user?.id, searchParams]);

  const selectedFormatMeta = useMemo(
    () => formats.find((f) => f.format === format),
    [formats, format]
  );

  const supportedTeamCounts = useMemo(
    () => selectedFormatMeta?.supportedTeamCounts ?? [4, 8],
    [selectedFormatMeta]
  );

  // Keep maxTeams valid when switching formats
  useEffect(() => {
    if (supportedTeamCounts.length > 0 && !supportedTeamCounts.includes(maxTeams)) {
      setMaxTeams(supportedTeamCounts[0]);
    }
  }, [supportedTeamCounts, maxTeams]);

  const requiredMatchCount = useMemo(
    () => calcMatchCount(format, maxTeams),
    [format, maxTeams]
  );

  useEffect(() => {
    setTeamNames((prev) =>
      Array.from({ length: maxTeams }, (_, i) => prev[i] || `Squad ${i + 1}`)
    );
  }, [maxTeams]);

  const generateDefaultSlot = (index: number): ScheduleSlot => {
    const base = startDate ? new Date(`${startDate}T00:00:00`) : new Date('2027-01-05T00:00:00');
    const offsetDays = Math.floor(index / 2) * 2;
    const d = new Date(base.getTime() + offsetDays * 86400000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return {
      date: `${yyyy}-${mm}-${dd}`,
      startTime: index % 2 === 0 ? '19:30' : '21:00',
      durationMinutes: 60,
      location: 'Maadi Turf Arena, Pitch 1',
    };
  };

  useEffect(() => {
    setScheduleSlots((prev) =>
      Array.from({ length: requiredMatchCount }, (_, i) => prev[i] ?? generateDefaultSlot(i))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requiredMatchCount]);

  if (!isVerifiedRole(UserRole.ORGANIZER)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="font-display text-3xl font-bold uppercase text-ink">
          Organizer access required
        </h1>
        <Link href="/login" className="text-sm font-semibold text-volt hover:underline">
          Sign in as Organizer
        </Link>
      </div>
    );
  }

  const selectedSponsor = acceptedRequests.find((r) => r.id === sponsorshipId);

  // Per-row schedule validation (Section 2.9: show an error per incomplete row)
  const rowErrors = scheduleSlots.map((slot) =>
    validateScheduleRow(slot, startDate, endDate)
  );
  const incompleteRowCount = rowErrors.filter((errs) => errs.length > 0).length;
  const scheduleComplete =
    scheduleSlots.length === requiredMatchCount && incompleteRowCount === 0;

  const dateRangeInvalid = Boolean(startDate && endDate && endDate < startDate);
  const canPublish = Boolean(
    selectedSponsor &&
      name.trim() &&
      rules.trim() &&
      !dateRangeInvalid &&
      scheduleComplete
  );

  const handleAutoFillMissing = () => {
    setScheduleSlots((prev) =>
      prev.map((slot, idx) => {
        const def = generateDefaultSlot(idx);
        return {
          date:
            slot.date && (!startDate || slot.date >= startDate) && (!endDate || slot.date <= endDate)
              ? slot.date
              : def.date,
          startTime: slot.startTime || def.startTime,
          durationMinutes:
            slot.durationMinutes >= 30 && slot.durationMinutes <= 180
              ? slot.durationMinutes
              : def.durationMinutes,
          location: slot.location.trim() ? slot.location : def.location,
        };
      })
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPublish) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sponsorshipRequestId: sponsorshipId,
          name,
          description,
          format,
          requiredSkillLevel,
          maxTeams,
          playersPerTeam,
          registrationRequirements: `Minimum skill: ${requiredSkillLevel}. One team per player.`,
          startDate,
          endDate,
          rules,
          teamNames,
          scheduleSlots,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not publish tournament.');
        return;
      }
      pushToast(
        'Tournament published',
        'success',
        `${data.tournament.name} schedule generated.`
      );
      router.push(`/tournaments/${data.tournament.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/organizer"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        <span>Back to organizer dashboard</span>
      </Link>

      <div className="pb-5 border-b border-line flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
          Create tournament
        </h1>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-rec">
          <Video className="w-3.5 h-3.5" strokeWidth={2} />
          <span>AI Camera required for all tournaments</span>
        </span>
      </div>

      {loading ? (
        <div className="h-56 rounded-card bg-surface animate-pulse border border-line" />
      ) : acceptedRequests.length === 0 ? (
        <div className="p-10 rounded-card border border-line bg-surface text-center space-y-3">
          <Trophy className="w-8 h-8 text-volt mx-auto" strokeWidth={2} />
          <h2 className="font-display text-2xl font-bold uppercase text-ink">
            No accepted sponsorship requests available
          </h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Accept a sponsor proposal first before creating and publishing a tournament.
          </p>
          <Link
            href="/organizer"
            className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center transition-colors"
          >
            Review sponsorship requests
          </Link>
        </div>
      ) : (
        <form onSubmit={handlePublish} className="space-y-6">
          {/* Section 1: Accepted Sponsorship Context */}
          <section className="p-5 sm:p-6 rounded-card border border-line bg-surface space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                1. Accepted sponsorship
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <Lock className="w-3.5 h-3.5 text-volt" strokeWidth={2} />
                <span>Sponsor and prize locked</span>
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="spon-pick"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Accepted proposal
                </label>
                <select
                  id="spon-pick"
                  value={sponsorshipId}
                  onChange={(e) => {
                    const next = acceptedRequests.find((r) => r.id === e.target.value);
                    setSponsorshipId(e.target.value);
                    if (next) {
                      setName(next.proposedTitle);
                      setDescription(next.notes);
                    }
                  }}
                  className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
                >
                  {acceptedRequests.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.proposedTitle} ({r.companyName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-xs font-medium text-ink-muted mb-1.5">
                  Sponsor
                </span>
                <div className="min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line flex items-center text-sm font-medium text-ink">
                  {selectedSponsor?.companyName}
                </div>
              </div>
              <div>
                <span className="block text-xs font-medium text-ink-muted mb-1.5">
                  Prize pool
                </span>
                <div className="min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line flex items-center font-display text-2xl font-bold tabular-nums text-volt">
                  {selectedSponsor
                    ? formatCurrency(selectedSponsor.prizeAmount, selectedSponsor.currency)
                    : '-'}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Data-Driven Format Picker + Live Structure Diagram (R13 & R14) */}
          <section className="p-5 sm:p-6 rounded-card border border-line bg-surface space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                2. Format and details
              </h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {formats.length} engine formats registered
              </span>
            </div>

            {/* Data-driven Format List (never hardcoded to 3 buttons) */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {formats.map((f) => {
                const active = format === f.format;
                const previewTeams = f.supportedTeamCounts.includes(maxTeams)
                  ? maxTeams
                  : f.supportedTeamCounts[0] ?? 4;
                const count = calcMatchCount(f.format, previewTeams);

                return (
                  <button
                    key={f.format}
                    type="button"
                    onClick={() => setFormat(f.format)}
                    className={cn(
                      'text-left p-4 rounded-control border transition-colors flex flex-col justify-between gap-2.5',
                      active
                        ? 'border-volt bg-surface-elevated'
                        : 'border-line bg-surface hover:border-line-strong'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-bold uppercase text-ink">
                        {f.label}
                      </span>
                      <span
                        className={cn(
                          'text-xs font-semibold tabular-nums',
                          active ? 'text-volt' : 'text-ink-muted'
                        )}
                      >
                        {count} matches
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">{f.summary}</p>
                    <div className="text-[11px] text-ink-secondary tabular-nums">
                      Team counts: {f.supportedTeamCounts.join(', ')}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Visual Structure Preview Diagram (R13 & R14) */}
            <div className="p-4 sm:p-5 rounded-control border border-line bg-surface-elevated">
              <FormatStructureDiagram
                format={format}
                teamCount={maxTeams}
                matchCount={requiredMatchCount}
              />
            </div>

            {/* Tournament Configuration Fields */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="t-name"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Tournament name
                </label>
                <input
                  id="t-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="t-teams"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Teams
                </label>
                <select
                  id="t-teams"
                  value={maxTeams}
                  onChange={(e) => setMaxTeams(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
                >
                  {supportedTeamCounts.map((cnt) => (
                    <option key={cnt} value={cnt}>
                      {cnt} teams
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="t-skill"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Minimum skill level
                </label>
                <select
                  id="t-skill"
                  value={requiredSkillLevel}
                  onChange={(e) => setRequiredSkillLevel(e.target.value as SkillLevel)}
                  className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
                >
                  <option value={SkillLevel.INTERMEDIATE}>Intermediate+</option>
                  <option value={SkillLevel.PROFESSIONAL}>Professional only</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="t-ppt"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Players per team
                </label>
                <input
                  id="t-ppt"
                  type="number"
                  min={5}
                  max={11}
                  value={playersPerTeam}
                  onChange={(e) => setPlayersPerTeam(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="t-start"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Start date
                </label>
                <input
                  id="t-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="t-end"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  End date
                </label>
                <input
                  id="t-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={cn(
                    'w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border text-sm tabular-nums text-ink',
                    dateRangeInvalid ? 'border-signal-error' : 'border-line-strong'
                  )}
                />
                {dateRangeInvalid && (
                  <p className="mt-1 text-[11px] text-signal-error">
                    End date must be on or after start date.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="t-rules"
                className="block text-xs font-medium text-ink-muted mb-1.5"
              >
                Rules and regulations
              </label>
              <textarea
                id="t-rules"
                rows={2}
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                className="w-full p-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
            </div>

            {/* Collapsible Optional Squad Names (keeps form uncluttered) */}
            <div className="border-t border-line pt-4">
              <button
                type="button"
                aria-expanded={squadNamesOpen}
                onClick={() => setSquadNamesOpen((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary hover:text-ink transition-colors"
              >
                <span>Customize initial team slots ({teamNames.length})</span>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 transition-transform duration-150',
                    squadNamesOpen && 'rotate-180'
                  )}
                  strokeWidth={2}
                />
              </button>

              {squadNamesOpen && (
                <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {teamNames.map((tn, i) => (
                    <input
                      key={i}
                      value={tn}
                      aria-label={`Team ${i + 1} name`}
                      onChange={(e) =>
                        setTeamNames((prev) =>
                          prev.map((item, idx) => (idx === i ? e.target.value : item))
                        )
                      }
                      className="min-h-[38px] px-3 rounded-control bg-surface-elevated border border-line-strong text-xs text-ink"
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Section 3: Complete Match Schedule Builder with Per-Row Validation (R12 & Spec 5.4) */}
          <section className="p-5 sm:p-6 rounded-card border border-line bg-surface space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
                  3. Match schedule ({requiredMatchCount} fixtures)
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Every fixture needs a date within the tournament window, kick-off time, duration, and location.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {incompleteRowCount > 0 && (
                  <button
                    type="button"
                    onClick={handleAutoFillMissing}
                    className="min-h-[34px] px-3 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Auto-fill missing</span>
                  </button>
                )}

                {scheduleComplete ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] border border-signal-success/35 bg-signal-successSoft text-[11px] font-semibold uppercase tracking-wider text-signal-success">
                    <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                    <span>Schedule complete</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] border border-signal-error/35 bg-signal-errorSoft text-[11px] font-semibold uppercase tracking-wider text-signal-error tabular-nums">
                    <AlertCircle className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>
                      {incompleteRowCount} {incompleteRowCount === 1 ? 'row' : 'rows'} incomplete
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="scoreboard-table-wrapper">
              <table className="scoreboard-table">
                <thead>
                  <tr>
                    <th scope="col">Fixture</th>
                    <th scope="col">Date</th>
                    <th scope="col">Start time</th>
                    <th scope="col">Duration (m)</th>
                    <th scope="col">Exact location</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleSlots.map((slot, idx) => {
                    const errs = rowErrors[idx] ?? [];
                    const hasRowError = errs.length > 0;
                    const dateBad =
                      !slot.date ||
                      Boolean(startDate && endDate && (slot.date < startDate || slot.date > endDate));
                    const timeBad = !slot.startTime;
                    const durBad =
                      !slot.durationMinutes ||
                      slot.durationMinutes < 30 ||
                      slot.durationMinutes > 180;
                    const locBad = !slot.location.trim();

                    return (
                      <tr
                        key={idx}
                        className={cn(hasRowError && 'bg-signal-errorSoft/40')}
                      >
                        <th
                          scope="row"
                          className={cn(
                            'text-xs font-semibold',
                            hasRowError ? '!bg-surface text-signal-error' : 'text-ink'
                          )}
                        >
                          {getFixtureLabel(format, idx, maxTeams)}
                        </th>
                        <td>
                          <input
                            type="date"
                            aria-label={`Fixture ${idx + 1} date`}
                            value={slot.date}
                            onChange={(e) =>
                              setScheduleSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, date: e.target.value } : s
                                )
                              )
                            }
                            className={cn(
                              'min-h-[36px] px-2 rounded-control bg-surface-elevated border text-xs tabular-nums text-ink',
                              dateBad ? 'border-signal-error' : 'border-line-strong'
                            )}
                          />
                        </td>
                        <td>
                          <input
                            type="time"
                            aria-label={`Fixture ${idx + 1} start time`}
                            value={slot.startTime}
                            onChange={(e) =>
                              setScheduleSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, startTime: e.target.value } : s
                                )
                              )
                            }
                            className={cn(
                              'min-h-[36px] px-2 rounded-control bg-surface-elevated border text-xs tabular-nums text-ink',
                              timeBad ? 'border-signal-error' : 'border-line-strong'
                            )}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={30}
                            max={180}
                            aria-label={`Fixture ${idx + 1} duration`}
                            value={slot.durationMinutes || ''}
                            onChange={(e) =>
                              setScheduleSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx
                                    ? { ...s, durationMinutes: Number(e.target.value) }
                                    : s
                                )
                              )
                            }
                            className={cn(
                              'w-20 min-h-[36px] px-2 rounded-control bg-surface-elevated border text-xs tabular-nums text-ink',
                              durBad ? 'border-signal-error' : 'border-line-strong'
                            )}
                          />
                        </td>
                        <td>
                          <input
                            aria-label={`Fixture ${idx + 1} location`}
                            value={slot.location}
                            placeholder="Pitch name and number"
                            onChange={(e) =>
                              setScheduleSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, location: e.target.value } : s
                                )
                              )
                            }
                            className={cn(
                              'min-w-[200px] w-full min-h-[36px] px-2.5 rounded-control bg-surface-elevated border text-xs text-ink',
                              locBad ? 'border-signal-error' : 'border-line-strong'
                            )}
                          />
                        </td>
                        <td>
                          {hasRowError ? (
                            <span className="text-xs font-medium text-signal-error whitespace-nowrap">
                              {errs.join(', ')}
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-signal-success inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                              <span>Ready</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-control bg-signal-errorSoft border border-signal-error/45 text-sm text-signal-error"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-ink-muted">
              {canPublish
                ? `Ready to generate ${requiredMatchCount} fixtures and open registration.`
                : 'Complete all required tournament details and schedule rows to publish.'}
            </span>
            <button
              type="submit"
              disabled={!canPublish || submitting}
              className="min-h-[44px] px-6 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-sm font-semibold disabled:opacity-40 transition-colors"
            >
              {submitting ? 'Publishing...' : 'Publish tournament'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function CreateTournamentPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-12 text-sm text-ink-muted">
          Loading tournament builder...
        </div>
      }
    >
      <CreateTournamentInner />
    </Suspense>
  );
}
