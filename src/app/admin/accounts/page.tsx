'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { AccountStatus, ROLE_LABEL, UserRole } from '@/domain/enums';
import { UserAccount } from '@/domain/types';
import { cn } from '@/lib/utils';
import { AccountStatusChip } from '@/components/ui/StatusChip';
import { DialogModal } from '@/components/ui/DialogModal';
import { useApp } from '@/components/providers/AppProvider';

type SafeUser = Omit<UserAccount, 'password'>;

const PERMISSION_MATRIX = [
  { capability: 'View public results, standings, and stats', player: true, organizer: true, sponsor: true, admin: true },
  { capability: 'Vote for Player of the Week (verified)', player: true, organizer: true, sponsor: true, admin: true },
  { capability: 'Join open matches and tournaments (Intermediate+)', player: true, organizer: false, sponsor: false, admin: false },
  { capability: 'Create, edit, or cancel matches and submit results', player: false, organizer: true, sponsor: false, admin: false },
  { capability: 'Accept sponsorships and publish tournaments', player: false, organizer: true, sponsor: false, admin: false },
  { capability: 'Send tournament sponsorship requests and contact players', player: false, organizer: false, sponsor: true, admin: false },
  { capability: 'Verify user accounts and oversee system', player: false, organizer: false, sponsor: false, admin: true },
];

export default function AdminAccountsPage() {
  const { isVerifiedRole, pushToast } = useApp();
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    user: SafeUser;
    mode: 'SUSPEND' | 'REJECT';
  } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/users', { cache: 'no-store' });
    const data = await res.json();
    setUsers(data.users ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!isVerifiedRole(UserRole.ADMIN)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-ink">
          Administrator access only
        </h1>
      </div>
    );
  }

  const filtered =
    roleFilter === 'ALL' ? users : users.filter((u) => u.role === roleFilter);

  const runDecision = async (target: SafeUser, decision: 'APPROVE' | 'REJECT', label: string) => {
    setBusyId(target.id);
    try {
      const res = await fetch(`/api/admin/users/${target.id}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        pushToast(label, 'success', `${target.fullName} updated.`);
        setPendingAction(null);
        await load();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink leading-none">
          Accounts and roles
        </h1>

        <select
          aria-label="Filter accounts by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'ALL' | UserRole)}
          className="min-h-[40px] px-3 rounded-control bg-surface border border-line-strong text-xs font-medium text-ink"
        >
          <option value="ALL">All roles ({users.length})</option>
          <option value={UserRole.PLAYER}>Players</option>
          <option value={UserRole.ORGANIZER}>Organizers</option>
          <option value={UserRole.SPONSOR}>Sponsors</option>
          <option value={UserRole.ADMIN}>System Admins</option>
        </select>
      </div>

      {/* Quiet, dense accounts table (Section 2.13: badge ONLY when not Verified; split Suspend & Reject; confirm step) */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Registered accounts"
        className="scoreboard-table-wrapper"
      >
        <table className="scoreboard-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Email</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <th scope="row" className="text-sm font-semibold text-ink">
                  {u.fullName}
                </th>
                <td className="text-xs font-medium text-ink-secondary">
                  {ROLE_LABEL[u.role]}
                </td>
                <td>
                  {u.status === AccountStatus.VERIFIED ? (
                    <span className="text-xs text-ink-muted">Verified</span>
                  ) : (
                    <AccountStatusChip status={u.status} />
                  )}
                </td>
                <td className="text-xs text-ink-secondary">{u.email}</td>
                <td>
                  {u.role !== UserRole.ADMIN && (
                    <div className="flex items-center justify-end gap-1.5">
                      {u.status === AccountStatus.VERIFIED && (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => setPendingAction({ user: u, mode: 'SUSPEND' })}
                          className="min-h-[32px] px-3 rounded-control border border-signal-error/40 text-signal-error hover:bg-signal-errorSoft text-xs font-semibold disabled:opacity-50 transition-colors"
                        >
                          Suspend
                        </button>
                      )}

                      {u.status === AccountStatus.PENDING && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => runDecision(u, 'APPROVE', 'Account verified')}
                            className="min-h-[32px] px-3 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold disabled:opacity-50 transition-colors"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => setPendingAction({ user: u, mode: 'REJECT' })}
                            className="min-h-[32px] px-3 rounded-control border border-signal-error/40 text-signal-error hover:bg-signal-errorSoft text-xs font-semibold disabled:opacity-50 transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {u.status === AccountStatus.REJECTED && (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => runDecision(u, 'APPROVE', 'Account reactivated')}
                          className="min-h-[32px] px-3 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink disabled:opacity-50 transition-colors"
                        >
                          Verify
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Collapsible Role Permission Matrix (keeps admin page calm) */}
      <section className="rounded-card border border-line bg-surface overflow-hidden">
        <button
          type="button"
          aria-expanded={matrixOpen}
          onClick={() => setMatrixOpen((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-elevated/50 transition-colors"
        >
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
            Single-role permission matrix
          </h2>
          <ChevronDown
            className={cn(
              'w-4 h-4 text-ink-muted transition-transform duration-150',
              matrixOpen && 'rotate-180 text-ink'
            )}
            strokeWidth={2}
          />
        </button>

        {matrixOpen && (
          <div className="border-t border-line">
            <div
              tabIndex={0}
              role="region"
              aria-label="Role permissions matrix"
              className="overflow-x-auto"
            >
              <table className="scoreboard-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th className="text-center">Player</th>
                    <th className="text-center">Organizer</th>
                    <th className="text-center">Sponsor</th>
                    <th className="text-center">Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_MATRIX.map((row) => (
                    <tr key={row.capability}>
                      <th scope="row" className="text-xs sm:text-sm font-medium text-ink">
                        {row.capability}
                      </th>
                      {[row.player, row.organizer, row.sponsor, row.admin].map((allowed, idx) => (
                        <td key={idx} className="text-center">
                          {allowed ? (
                            <Check
                              className="w-4 h-4 text-signal-success mx-auto"
                              strokeWidth={2.2}
                            />
                          ) : (
                            <X
                              className="w-4 h-4 text-ink-muted/35 mx-auto"
                              strokeWidth={2}
                            />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Confirm Step Modal for Suspend or Reject (Section 2.13) */}
      <DialogModal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title={
          pendingAction?.mode === 'SUSPEND'
            ? 'Confirm account suspension'
            : 'Confirm account rejection'
        }
        subtitle={
          pendingAction?.mode === 'SUSPEND'
            ? 'Suspended accounts lose access to role features until re-verified.'
            : 'Rejected applicants cannot access role features.'
        }
      >
        {pendingAction && (
          <div className="space-y-5 text-sm">
            <p className="text-ink-secondary">
              {pendingAction.mode === 'SUSPEND' ? 'Suspend' : 'Reject'}{' '}
              <strong className="text-ink">{pendingAction.user.fullName}</strong> (
              {ROLE_LABEL[pendingAction.user.role]}, {pendingAction.user.email})?
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="min-h-[38px] px-4 rounded-control border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === pendingAction.user.id}
                onClick={() =>
                  runDecision(
                    pendingAction.user,
                    'REJECT',
                    pendingAction.mode === 'SUSPEND' ? 'Account suspended' : 'Account rejected'
                  )
                }
                className="min-h-[38px] px-4 rounded-control bg-signal-error text-white text-xs font-semibold disabled:opacity-50"
              >
                {pendingAction.mode === 'SUSPEND' ? 'Confirm suspend' : 'Confirm reject'}
              </button>
            </div>
          </div>
        )}
      </DialogModal>
    </div>
  );
}
