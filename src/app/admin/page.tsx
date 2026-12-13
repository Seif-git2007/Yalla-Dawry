'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Eye, ShieldCheck, X } from 'lucide-react';
import { AccountStatus, ROLE_LABEL, UserRole } from '@/domain/enums';
import { UserAccount } from '@/domain/types';
import { DialogModal } from '@/components/ui/DialogModal';
import { AccountStatusChip } from '@/components/ui/StatusChip';
import { useApp } from '@/components/providers/AppProvider';

type SafeUser = Omit<UserAccount, 'password'>;

export default function AdminVerificationQueuePage() {
  const { isVerifiedRole, loadingSession, pushToast } = useApp();
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inspectUser, setInspectUser] = useState<SafeUser | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = await res.json();
      setUsers(data.users ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleDecision = async (userId: string, decision: 'APPROVE' | 'REJECT') => {
    setBusyId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          reason: decision === 'REJECT' ? 'Submitted registration details could not be verified.' : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast('Verification failed', 'error', data.error);
        return;
      }
      pushToast(
        decision === 'APPROVE' ? 'Account verified' : 'Account rejected',
        decision === 'APPROVE' ? 'success' : 'info',
        `${data.user.fullName} (${ROLE_LABEL[data.user.role as UserRole]}) updated.`
      );
      setInspectUser(null);
      await loadUsers();
    } finally {
      setBusyId(null);
    }
  };

  if (!loadingSession && !isVerifiedRole(UserRole.ADMIN)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-black uppercase">Administrator Access Only</h1>
        <p className="text-sm text-ink-muted">
          The System Administrator is the sole role authorized to verify accounts.
        </p>
        <Link href="/login" className="min-h-[44px] px-5 rounded-control bg-volt text-volt-ink font-bold text-sm inline-flex items-center">
          Log in as Admin
        </Link>
      </div>
    );
  }

  const pending = users.filter((u) => u.status === AccountStatus.PENDING);
  const verifiedCount = users.filter((u) => u.status === AccountStatus.VERIFIED).length;
  const rejectedCount = users.filter((u) => u.status === AccountStatus.REJECTED).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-volt inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            System Administration
          </div>
          <h1 className="font-display text-4xl font-black uppercase text-ink mt-1">
            Account Verification Queue
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="px-3 py-1.5 rounded-board bg-signal-warningSoft text-signal-warning font-bold">
            {pending.length} Pending
          </span>
          <span className="px-3 py-1.5 rounded-board bg-volt-soft border border-volt/35 text-volt font-bold">
            {verifiedCount} Verified
          </span>
          <span className="px-3 py-1.5 rounded-board bg-surface-elevated border border-line text-ink-muted font-bold">
            {rejectedCount} Rejected
          </span>
        </div>
      </div>

      {loading ? (
        <div className="h-52 rounded-board bg-surface animate-pulse border border-line" />
      ) : pending.length === 0 ? (
        <div className="p-10 rounded-board border border-line bg-surface text-center space-y-2">
          <h2 className="font-display text-2xl font-bold uppercase text-ink">
            Verification queue is clear
          </h2>
          <p className="text-sm text-ink-muted">
            All submitted accounts have been reviewed. Register a new account to test verification live.
          </p>
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-label="Pending verification queue" className="scoreboard-table-wrapper">
          <table className="scoreboard-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Single Role</th>
                <th>Email & Phone</th>
                <th>Details</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((u) => (
                <tr key={u.id}>
                  <th scope="row" className="text-sm font-bold text-ink">
                    {u.fullName}
                  </th>
                  <td>
                    <span className="px-2 py-0.5 rounded-board bg-volt-soft border border-volt/30 text-xs font-bold text-volt">
                      {ROLE_LABEL[u.role]}
                    </span>
                  </td>
                  <td className="text-xs text-ink-secondary">
                    <div>{u.email}</div>
                    <div className="text-ink-muted tabular-nums">{u.phone}</div>
                  </td>
                  <td className="text-xs text-ink-secondary">
                    {u.playerProfile && `${u.playerProfile.playerType}, Age ${u.playerProfile.age}`}
                    {u.organizerProfile && u.organizerProfile.organizationName}
                    {u.sponsorProfile && u.sponsorProfile.companyName}
                  </td>
                  <td className="text-xs text-ink-muted tabular-nums">
                    {u.createdAt.slice(0, 10)}
                  </td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectUser(u)}
                        className="min-h-[34px] px-2.5 rounded-control border border-line-strong text-xs font-semibold text-ink hover:border-volt inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleDecision(u.id, 'APPROVE')}
                        className="min-h-[34px] px-3 rounded-control bg-volt-soft border border-volt/35 text-volt hover:bg-volt hover:text-volt-ink text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleDecision(u.id, 'REJECT')}
                        className="min-h-[34px] px-3 rounded-control border border-signal-error/50 text-signal-error hover:bg-signal-errorSoft text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DialogModal
        open={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title={inspectUser?.fullName || 'Account Details'}
        subtitle="Verify registration details before unlocking role permissions"
      >
        {inspectUser && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-board bg-volt-soft text-volt text-xs font-bold uppercase">
                Assigned Role: {ROLE_LABEL[inspectUser.role]}
              </span>
              <AccountStatusChip status={inspectUser.status} />
            </div>

            <dl className="grid grid-cols-2 gap-3 p-4 rounded-board bg-surface-elevated border border-line text-xs">
              <div>
                <dt className="text-ink-muted uppercase font-semibold">Email</dt>
                <dd className="text-ink font-medium mt-0.5">{inspectUser.email}</dd>
              </div>
              <div>
                <dt className="text-ink-muted uppercase font-semibold">Phone</dt>
                <dd className="text-ink font-medium mt-0.5 tabular-nums">{inspectUser.phone}</dd>
              </div>
              <div>
                <dt className="text-ink-muted uppercase font-semibold">Registered</dt>
                <dd className="text-ink font-medium mt-0.5 tabular-nums">
                  {inspectUser.createdAt.slice(0, 16).replace('T', ' ')}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted uppercase font-semibold">Role Metadata</dt>
                <dd className="text-ink font-medium mt-0.5">
                  {inspectUser.playerProfile
                    ? `${inspectUser.playerProfile.playerType}, ${inspectUser.playerProfile.city}`
                    : inspectUser.organizerProfile?.organizationName ||
                      inspectUser.sponsorProfile?.companyName ||
                      'System Admin'}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => handleDecision(inspectUser.id, 'REJECT')}
                className="min-h-[42px] px-4 rounded-control border border-signal-error/50 text-signal-error text-sm font-bold"
              >
                Reject Account
              </button>
              <button
                type="button"
                onClick={() => handleDecision(inspectUser.id, 'APPROVE')}
                className="min-h-[42px] px-5 rounded-control bg-volt-soft border border-volt/35 text-volt hover:bg-volt hover:text-volt-ink text-sm font-bold transition-colors"
              >
                Approve & Verify
              </button>
            </div>
          </div>
        )}
      </DialogModal>
    </div>
  );
}
