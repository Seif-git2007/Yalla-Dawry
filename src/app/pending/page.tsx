'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import { AccountStatus, ROLE_LABEL } from '@/domain/enums';
import { useApp } from '@/components/providers/AppProvider';

export default function PendingVerificationPage() {
  const { user, loginDemo } = useApp();

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-black uppercase">Sign in to check status</h1>
        <p className="text-sm text-ink-muted">
          You are currently browsing as a public visitor.
        </p>
        <Link
          href="/login"
          className="min-h-[44px] px-6 rounded-control bg-volt text-volt-ink font-bold text-sm inline-flex items-center gap-2"
        >
          Go to Login <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const isVerified = user.status === AccountStatus.VERIFIED;
  const isRejected = user.status === AccountStatus.REJECTED;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-card border border-line-strong bg-surface p-7 sm:p-9 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-board bg-surface-elevated border border-line-pitch flex items-center justify-center shrink-0">
            {isVerified ? (
              <CheckCircle2 className="w-6 h-6 text-signal-success" />
            ) : isRejected ? (
              <XCircle className="w-6 h-6 text-signal-error" />
            ) : (
              <Clock className="w-6 h-6 text-signal-warning" />
            )}
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-volt">
              {ROLE_LABEL[user.role]} Account
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-ink mt-1">
              {isVerified
                ? 'Account Verified'
                : isRejected
                ? 'Verification Declined'
                : 'Awaiting Administrator Verification'}
            </h1>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              {isVerified
                ? 'Your account has been verified by the System Administrator. All features for your role are now unlocked.'
                : isRejected
                ? user.rejectionReason ||
                  'The System Administrator declined your verification request. Contact support or submit updated details.'
                : `Hi ${user.fullName}, your ${ROLE_LABEL[user.role]} account is in the System Administrator verification queue. While you wait, you can browse public match results, tournament standings, and player leaderboards.`}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-board bg-surface-elevated border border-signal-success/30">
            <div className="text-xs font-bold text-signal-success uppercase">1. Registered</div>
            <p className="text-xs text-ink-muted mt-1">Profile & single role submitted.</p>
          </div>
          <div className="p-3.5 rounded-board bg-surface-elevated border border-signal-warning/40">
            <div className="text-xs font-bold text-signal-warning uppercase">2. Admin Review</div>
            <p className="text-xs text-ink-muted mt-1">
              {isVerified ? 'Approved by Admin.' : 'System Admin verifies identity.'}
            </p>
          </div>
          <div className="p-3.5 rounded-board bg-surface-elevated border border-line">
            <div className="text-xs font-bold text-ink-secondary uppercase">3. Role Unlocked</div>
            <p className="text-xs text-ink-muted mt-1">Full {ROLE_LABEL[user.role]} workspace active.</p>
          </div>
        </div>

        <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/stats"
              className="min-h-[44px] px-4 rounded-control border border-line-strong text-sm font-semibold text-ink hover:bg-surface-elevated inline-flex items-center"
            >
              Browse Public Stats
            </Link>
            <Link
              href="/tournaments"
              className="min-h-[44px] px-4 rounded-control border border-line-strong text-sm font-semibold text-ink hover:bg-surface-elevated inline-flex items-center"
            >
              View Tournaments
            </Link>
          </div>

          {!isVerified && (
            <button
              type="button"
              onClick={async () => {
                await loginDemo('admin@pitchdeck.eg');
                window.location.href = '/admin';
              }}
              className="min-h-[42px] px-4 rounded-control border border-line-pitch bg-volt-soft text-volt text-xs font-bold inline-flex items-center gap-1.5 hover:bg-volt hover:text-volt-ink transition-colors"
            >
              <ShieldAlert className="w-4 h-4" />
              Switch to Admin Queue
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
