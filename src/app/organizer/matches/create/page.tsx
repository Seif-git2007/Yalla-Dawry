'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Check, Shield, Users, Video } from 'lucide-react';
import { MatchStatus, TeamSize, UserRole } from '@/domain/enums';
import { MatchEntity } from '@/domain/types';
import { cn } from '@/lib/utils';
import { MatchCard } from '@/components/match/MatchCard';
import { useApp } from '@/components/providers/AppProvider';

const STEPS = [
  '1. Format',
  '2. Date & time',
  '3. Location',
  '4. Rules & camera',
  '5. Review',
];

export default function CreateMatchPage() {
  const router = useRouter();
  const { user, isVerifiedRole, pushToast } = useApp();

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [teamSize, setTeamSize] = useState<TeamSize>(7);
  const [date, setDate] = useState('2026-12-23');
  const [startTime, setStartTime] = useState('20:00');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [location, setLocation] = useState('');
  const [area, setArea] = useState('Maadi');
  const [description, setDescription] = useState('');
  const [regulations, setRegulations] = useState(
    'Turf boots only. No slide tackles. Arrive 15 minutes before kick-off.'
  );
  const [isAiRecorded, setIsAiRecorded] = useState(true);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (!isVerifiedRole(UserRole.ORGANIZER) || !user) {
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

  const fieldErrors: Record<string, string> = {};
  if (!title.trim()) fieldErrors.title = 'Enter a match title.';
  if (!date) fieldErrors.date = 'Choose a match date.';
  if (!startTime) fieldErrors.startTime = 'Enter a kick-off time.';
  if (!durationMinutes || durationMinutes < 30 || durationMinutes > 180) {
    fieldErrors.durationMinutes = 'Duration must be between 30 and 180 minutes.';
  }
  if (!location.trim()) fieldErrors.location = 'Enter the exact pitch location.';
  if (!description.trim()) fieldErrors.description = 'Add a short match description.';
  if (!regulations.trim()) fieldErrors.regulations = 'Add pitch regulations.';

  const missingLabels = Object.keys(fieldErrors);
  const canPublish = missingLabels.length === 0;

  const markTouched = (key: string) =>
    setTouched((prev) => ({ ...prev, [key]: true }));

  const previewMatch: MatchEntity = {
    id: 'preview',
    title: title || 'Match Title Preview',
    organizerId: user.id,
    organizerName: user.fullName,
    teamSize,
    totalSpots: teamSize * 2,
    requiredGoalkeepers: 2,
    requiredOutfield: teamSize * 2 - 2,
    date,
    startTime,
    durationMinutes,
    location: location || 'Exact Pitch Location',
    area,
    regulations,
    description,
    isAiRecorded,
    status: MatchStatus.OPEN,
    registrations: [],
    createdAt: new Date().toISOString(),
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPublish) {
      setTouched({
        title: true,
        date: true,
        startTime: true,
        durationMinutes: true,
        location: true,
        description: true,
        regulations: true,
      });
      return;
    }
    setSubmitting(true);
    setServerError('');
    try {
      const res = await fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          teamSize,
          date,
          startTime,
          durationMinutes,
          location,
          area,
          description,
          regulations,
          isAiRecorded,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || 'Could not publish match.');
        return;
      }
      pushToast(
        'Match published',
        'success',
        `${data.match.title} is now open for player registration.`
      );
      router.push(`/matches/${data.match.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/organizer"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        <span>Back to organizer dashboard</span>
      </Link>

      <div className="pb-5 border-b border-line">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
          Create match
        </h1>
      </div>

      {/* Stepper Bar */}
      <div className="border-b border-line overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-6 min-w-max">
          {STEPS.map((label, idx) => {
            const active = step === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className={cn(
                  'relative pb-3 text-sm whitespace-nowrap transition-colors',
                  active
                    ? 'text-volt font-semibold'
                    : 'font-medium text-ink-muted hover:text-ink-secondary'
                )}
              >
                {label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-volt rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handlePublish}
          className="lg:col-span-7 p-6 rounded-card border border-line bg-surface space-y-6"
        >
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label htmlFor="m-title" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Match title
                </label>
                <input
                  id="m-title"
                  value={title}
                  onBlur={() => markTouched('title')}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Maadi Tuesday Night 7v7"
                  className={cn(
                    'w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border text-sm text-ink',
                    touched.title && fieldErrors.title ? 'border-signal-error' : 'border-line-strong'
                  )}
                />
                {touched.title && fieldErrors.title && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.title}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-ink-muted mb-2">
                  Team size (5 to 9 a-side)
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {([5, 6, 7, 8, 9] as TeamSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setTeamSize(sz)}
                      className={cn(
                        'min-h-[48px] rounded-control border font-display text-xl font-bold tabular-nums transition-colors',
                        teamSize === sz
                          ? 'border-volt bg-volt text-volt-ink'
                          : 'border-line-strong bg-surface-elevated text-ink hover:border-ink-secondary'
                      )}
                    >
                      {sz}v{sz}
                    </button>
                  ))}
                </div>

                {/* Structured Squad Allocation Telemetry Panel */}
                <div className="mt-4 rounded-control border border-line-strong bg-surface-elevated overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-line flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                      <Users className="w-3.5 h-3.5 text-volt" strokeWidth={2} />
                      <span>Auto-balanced squad allocation</span>
                    </span>
                    <span className="tabular-nums text-ink-secondary">
                      Team A ({teamSize}) vs Team B ({teamSize})
                    </span>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-line tabular-nums">
                    <div className="p-3.5">
                      <div className="text-[11px] text-ink-muted">Total spots</div>
                      <div className="font-display text-3xl font-bold text-ink leading-none mt-1.5">
                        {teamSize * 2}
                      </div>
                      <div className="text-[11px] text-ink-muted mt-1">
                        {teamSize}-a-side match
                      </div>
                    </div>

                    <div className="p-3.5">
                      <div className="text-[11px] text-ink-muted inline-flex items-center gap-1">
                        <Shield className="w-3 h-3 text-volt" strokeWidth={2} />
                        <span>Goalkeepers</span>
                      </div>
                      <div className="font-display text-3xl font-bold text-volt leading-none mt-1.5">
                        2
                      </div>
                      <div className="text-[11px] text-ink-muted mt-1">1 per team (fixed)</div>
                    </div>

                    <div className="p-3.5">
                      <div className="text-[11px] text-ink-muted">Outfield</div>
                      <div className="font-display text-3xl font-bold text-ink leading-none mt-1.5">
                        {teamSize * 2 - 2}
                      </div>
                      <div className="text-[11px] text-ink-muted mt-1">
                        {teamSize - 1} per team
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="m-date" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Exact date
                </label>
                <input
                  id="m-date"
                  type="date"
                  value={date}
                  onBlur={() => markTouched('date')}
                  onChange={(e) => setDate(e.target.value)}
                  className={cn(
                    'w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border text-sm tabular-nums text-ink',
                    touched.date && fieldErrors.date ? 'border-signal-error' : 'border-line-strong'
                  )}
                />
                {touched.date && fieldErrors.date && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.date}</p>
                )}
              </div>
              <div>
                <label htmlFor="m-time" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Start time
                </label>
                <input
                  id="m-time"
                  type="time"
                  value={startTime}
                  onBlur={() => markTouched('startTime')}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={cn(
                    'w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border text-sm tabular-nums text-ink',
                    touched.startTime && fieldErrors.startTime
                      ? 'border-signal-error'
                      : 'border-line-strong'
                  )}
                />
                {touched.startTime && fieldErrors.startTime && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.startTime}</p>
                )}
              </div>
              <div>
                <label htmlFor="m-dur" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Duration (min)
                </label>
                <input
                  id="m-dur"
                  type="number"
                  min={30}
                  max={180}
                  step={10}
                  value={durationMinutes}
                  onBlur={() => markTouched('durationMinutes')}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className={cn(
                    'w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border text-sm tabular-nums text-ink',
                    touched.durationMinutes && fieldErrors.durationMinutes
                      ? 'border-signal-error'
                      : 'border-line-strong'
                  )}
                />
                {touched.durationMinutes && fieldErrors.durationMinutes && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.durationMinutes}</p>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="m-loc" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Exact pitch location
                </label>
                <input
                  id="m-loc"
                  value={location}
                  onBlur={() => markTouched('location')}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Maadi Turf Arena, Pitch 3"
                  className={cn(
                    'w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border text-sm text-ink',
                    touched.location && fieldErrors.location
                      ? 'border-signal-error'
                      : 'border-line-strong'
                  )}
                />
                {touched.location && fieldErrors.location && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.location}</p>
                )}
              </div>
              <div>
                <label htmlFor="m-area" className="block text-xs font-medium text-ink-muted mb-1.5">
                  District / Area
                </label>
                <input
                  id="m-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Maadi, Nasr City, Heliopolis, New Cairo..."
                  className="w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="m-desc" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Match description
                </label>
                <textarea
                  id="m-desc"
                  rows={3}
                  value={description}
                  onBlur={() => markTouched('description')}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe tempo, bibs, and turf surface..."
                  className={cn(
                    'w-full p-3 rounded-control bg-surface-elevated border text-sm text-ink',
                    touched.description && fieldErrors.description
                      ? 'border-signal-error'
                      : 'border-line-strong'
                  )}
                />
                {touched.description && fieldErrors.description && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="m-reg" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Match regulations
                </label>
                <textarea
                  id="m-reg"
                  rows={3}
                  value={regulations}
                  onBlur={() => markTouched('regulations')}
                  onChange={(e) => setRegulations(e.target.value)}
                  className={cn(
                    'w-full p-3 rounded-control bg-surface-elevated border text-sm text-ink',
                    touched.regulations && fieldErrors.regulations
                      ? 'border-signal-error'
                      : 'border-line-strong'
                  )}
                />
                {touched.regulations && fieldErrors.regulations && (
                  <p className="mt-1 text-xs text-signal-error">{fieldErrors.regulations}</p>
                )}
              </div>

              <label className="flex items-start gap-3 p-4 rounded-control border border-line-strong bg-surface-elevated cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAiRecorded}
                  onChange={(e) => setIsAiRecorded(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--signal-rec)]"
                />
                <div>
                  <div className="text-sm font-semibold text-ink inline-flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-signal-rec" strokeWidth={2} />
                    <span>Record with AI Camera</span>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">
                    When enabled, scores, scorers, assists, and saves update automatically from camera event data. Otherwise you enter results manually.
                  </p>
                </div>
              </label>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              {canPublish ? (
                <div className="p-4 rounded-control border border-signal-success/35 bg-signal-successSoft flex items-center gap-2.5 text-sm text-signal-success font-medium">
                  <Check className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                  <span>All required fields validated. Ready to publish.</span>
                </div>
              ) : (
                <div className="p-4 rounded-control border border-signal-error/40 bg-signal-errorSoft space-y-2 text-xs">
                  <div className="font-semibold text-signal-error flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>Complete these fields before publishing:</span>
                  </div>
                  <ul className="list-disc pl-5 text-ink space-y-0.5">
                    {Object.values(fieldErrors).map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs text-ink-muted">
                Check the live published card preview on the right before confirming.
              </p>
            </div>
          )}

          {serverError && (
            <div className="p-3 rounded-control bg-signal-errorSoft border border-signal-error/45 text-sm text-signal-error">
              {serverError}
            </div>
          )}

          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[40px] px-4 rounded-control border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-40"
            >
              Previous
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="min-h-[40px] px-5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors"
              >
                Next step
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canPublish || submitting}
                className="min-h-[40px] px-6 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold disabled:opacity-40 transition-colors"
              >
                {submitting ? 'Publishing...' : 'Publish match'}
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-24">
          <div className="text-xs font-medium text-ink-muted">Live published card preview</div>
          <MatchCard match={previewMatch} isPreview />
        </div>
      </div>
    </div>
  );
}
