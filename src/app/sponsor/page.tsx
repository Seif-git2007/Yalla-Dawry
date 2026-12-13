'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Handshake, Plus, Send, Trophy } from 'lucide-react';
import { AccountStatus, SponsorshipStatus, UserRole } from '@/domain/enums';
import { SponsorshipRequest, UserAccount } from '@/domain/types';
import { cn, formatCurrency } from '@/lib/utils';
import { DialogModal } from '@/components/ui/DialogModal';
import { SponsorshipStatusChip } from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafeUser = Omit<UserAccount, 'password'>;
type ReqFilter = 'ALL' | SponsorshipStatus;

export default function SponsorDashboardPage() {
  const { user, isVerifiedRole, loadingSession, pushToast } = useApp();
  const [requests, setRequests] = useState<SponsorshipRequest[]>([]);
  const [organizers, setOrganizers] = useState<SafeUser[]>([]);
  const [statusFilter, setStatusFilter] = useState<ReqFilter>('ALL');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [organizerId, setOrganizerId] = useState('');
  const [proposedTitle, setProposedTitle] = useState('');
  const [prizeAmount, setPrizeAmount] = useState('25000');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [sRes, uRes] = await Promise.all([
        fetch('/api/sponsorships', { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);
      const [sData, uData] = await Promise.all([sRes.json(), uRes.json()]);
      setRequests(sData.requests ?? []);
      const orgs = (uData.users ?? []).filter(
        (u: SafeUser) =>
          u.role === UserRole.ORGANIZER && u.status === AccountStatus.VERIFIED
      );
      setOrganizers(orgs);
      if (orgs[0] && !organizerId) setOrganizerId(orgs[0].id);
    } finally {
      setLoading(false);
    }
  }, [organizerId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/sponsorships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizerId,
          proposedTitle,
          prizeAmount: Number(prizeAmount),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast('Request failed', 'error', data.error);
        return;
      }
      setModalOpen(false);
      setProposedTitle('');
      setNotes('');
      pushToast('Sponsorship request sent', 'success', 'Awaiting Organizer response.');
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  };

  if (!loadingSession && !isVerifiedRole(UserRole.SPONSOR)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase text-ink">
          Sponsor workspace
        </h1>
        <p className="text-sm text-ink-muted">
          Sign in with a verified Sponsor account to propose tournaments and contact players.
        </p>
        <Link
          href="/login"
          className="min-h-[40px] px-5 rounded-control bg-primary text-primary-ink font-semibold text-xs inline-flex items-center"
        >
          Sign in as Sponsor
        </Link>
      </div>
    );
  }

  const myRequests = requests.filter((r) => r.sponsorId === user?.id);
  const filteredRequests =
    statusFilter === 'ALL'
      ? myRequests
      : myRequests.filter((r) => r.status === statusFilter);

  const filterTabs: Array<{ key: ReqFilter; label: string; count: number }> = [
    { key: 'ALL', label: 'All', count: myRequests.length },
    {
      key: SponsorshipStatus.PENDING,
      label: 'Pending',
      count: myRequests.filter((r) => r.status === SponsorshipStatus.PENDING).length,
    },
    {
      key: SponsorshipStatus.ACCEPTED,
      label: 'Accepted',
      count: myRequests.filter((r) => r.status === SponsorshipStatus.ACCEPTED).length,
    },
    {
      key: SponsorshipStatus.REJECTED,
      label: 'Rejected',
      count: myRequests.filter((r) => r.status === SponsorshipStatus.REJECTED).length,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
            Sponsorship requests
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={2.2} />
          <span>Propose tournament</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="border-b border-line overflow-x-auto no-scrollbar">
        <div role="tablist" aria-label="Filter proposals" className="flex items-center gap-6 min-w-max">
          {filterTabs.map((t) => {
            const active = statusFilter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(t.key)}
                className={cn(
                  'relative pb-3 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors',
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary'
                )}
              >
                <span>{t.label}</span>
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    active ? 'text-volt font-semibold' : 'text-ink-muted'
                  )}
                >
                  {t.count}
                </span>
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

      {/* Clean Proposal Thread List (Section 2.11) */}
      {loading ? (
        <div className="h-44 rounded-card bg-surface animate-pulse border border-line" />
      ) : filteredRequests.length === 0 ? (
        <div className="p-10 rounded-card border border-line bg-surface text-center space-y-3">
          <Handshake className="w-7 h-7 text-ink-muted mx-auto" strokeWidth={2} />
          <div className="font-display text-2xl font-bold uppercase text-ink">
            No sponsorship proposals here
          </div>
          <p className="text-sm text-ink-muted">
            Send a tournament proposal with your prize amount to any verified Organizer.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => (
            <article
              key={req.id}
              className="rounded-card border border-line hover:border-line-strong bg-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-colors"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <SponsorshipStatusChip status={req.status} />
                  <span className="text-xs text-ink-muted tabular-nums">
                    Sent {req.createdAt.slice(0, 10)}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-ink leading-tight">
                  {req.proposedTitle}
                </h2>
                <p className="text-xs text-ink-secondary">
                  Organizer: <strong className="text-ink font-medium">{req.organizerName}</strong>
                </p>
                {req.notes && (
                  <p className="text-sm text-ink-secondary max-w-[68ch] leading-relaxed">
                    {req.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0">
                <div className="text-left lg:text-right">
                  <div className="text-[11px] text-ink-muted">Proposed prize</div>
                  <div className="font-display text-2xl font-bold tabular-nums text-volt leading-tight">
                    {formatCurrency(req.prizeAmount, req.currency)}
                  </div>
                </div>

                {req.linkedTournamentId ? (
                  <Link
                    href={`/tournaments/${req.linkedTournamentId}`}
                    className="min-h-[38px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Open tournament</span>
                  </Link>
                ) : req.status === SponsorshipStatus.ACCEPTED ? (
                  <span className="text-xs text-ink-muted">
                    Accepted, awaiting organizer schedule
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* New Proposal Modal */}
      <DialogModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Propose sponsored tournament"
        subtitle="Send a tournament creation request and prize amount to a verified Organizer."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="req-org" className="block text-xs font-medium text-ink-muted mb-1.5">
              Organizer
            </label>
            <select
              id="req-org"
              value={organizerId}
              onChange={(e) => setOrganizerId(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            >
              {organizers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.fullName} ({o.organizerProfile?.organizationName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="req-title" className="block text-xs font-medium text-ink-muted mb-1.5">
              Proposed tournament name
            </label>
            <input
              id="req-title"
              required
              value={proposedTitle}
              onChange={(e) => setProposedTitle(e.target.value)}
              placeholder="e.g. Nile Spring 7v7 Cup"
              className="w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="req-prize" className="block text-xs font-medium text-ink-muted mb-1.5">
              Proposed prize amount (EGP)
            </label>
            <input
              id="req-prize"
              type="number"
              min={1000}
              step={500}
              required
              value={prizeAmount}
              onChange={(e) => setPrizeAmount(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
            />
          </div>

          <div>
            <label htmlFor="req-notes" className="block text-xs font-medium text-ink-muted mb-1.5">
              Preferences and notes
            </label>
            <textarea
              id="req-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred format, venue district, target dates..."
              className="w-full p-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] px-4 rounded-control border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{submitting ? 'Sending...' : 'Send proposal'}</span>
            </button>
          </div>
        </form>
      </DialogModal>
    </div>
  );
}
