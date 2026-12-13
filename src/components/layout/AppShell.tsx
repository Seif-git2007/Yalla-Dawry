'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  Handshake,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { AccountStatus, ROLE_LABEL, UserRole } from '@/domain/enums';
import { cn } from '@/lib/utils';
import { useApp } from '../providers/AppProvider';
import { BrandLogo } from '../ui/BrandLogo';
import { DialogModal } from '../ui/DialogModal';

const DEMO_ACCOUNTS = [
  {
    email: 'omar@pitchdeck.eg',
    name: 'Omar Hassan',
    role: 'Player, Professional (#09)',
    note: 'Eligible for tournaments; triggers 6-hour conflict on Nasr City 6v6.',
    redirect: '/player',
  },
  {
    email: 'youssef@pitchdeck.eg',
    name: 'Youssef El-Prince',
    role: 'Player, Beginner (#17)',
    note: 'Triggers Intermediate+ skill gate on tournaments.',
    redirect: '/tournaments',
  },
  {
    email: 'tarek@pitchdeck.eg',
    name: 'Tarek El-Shenawy',
    role: 'Goalkeeper, Professional (#01)',
    note: 'Goalkeeper card layout and saves leaderboard.',
    redirect: '/player',
  },
  {
    email: 'karim@pitchdeck.eg',
    name: 'Karim Tarek',
    role: 'Organizer',
    note: 'Create matches and tournaments, respond to sponsors, run AI Camera feed.',
    redirect: '/organizer',
  },
  {
    email: 'nile@pitchdeck.eg',
    name: 'Nadia El-Masry',
    role: 'Sponsor (Nile Athletics)',
    note: 'Send sponsorship requests and discover players.',
    redirect: '/sponsor',
  },
  {
    email: 'admin@pitchdeck.eg',
    name: 'Seif Mahrous',
    role: 'System Administrator',
    note: 'Verify pending accounts and monitor platform activity.',
    redirect: '/admin',
  },
];

interface NavLinkItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

function getRoleNavItems(role?: UserRole, status?: AccountStatus): NavLinkItem[] {
  const publicItems: NavLinkItem[] = [
    { href: '/matches', label: 'Matches', icon: Calendar },
    { href: '/tournaments', label: 'Tournaments', icon: Trophy },
    { href: '/stats', label: 'Stats', icon: Award },
  ];

  if (!role || status !== AccountStatus.VERIFIED) {
    return publicItems;
  }

  switch (role) {
    case UserRole.PLAYER:
      return [
        { href: '/player', label: 'Home', icon: LayoutDashboard },
        ...publicItems,
        { href: '/player/profile', label: 'My Profile', icon: User },
      ];
    case UserRole.ORGANIZER:
      return [
        { href: '/organizer', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/organizer/matches/create', label: 'Create Match', icon: PlusCircle },
        { href: '/organizer/tournaments/create', label: 'Create Tournament', icon: Trophy },
        { href: '/organizer/monitor', label: 'Monitor & Results', icon: Activity },
        { href: '/stats', label: 'Stats', icon: Award },
      ];
    case UserRole.SPONSOR:
      return [
        { href: '/sponsor', label: 'Requests', icon: Handshake },
        { href: '/sponsor/discover', label: 'Discover Players', icon: Users },
        { href: '/sponsor/profile', label: 'Profile', icon: User },
        { href: '/tournaments', label: 'Tournaments', icon: Trophy },
        { href: '/stats', label: 'Stats', icon: Award },
      ];
    case UserRole.ADMIN:
      return [
        { href: '/admin', label: 'Verification Queue', icon: ShieldCheck },
        { href: '/admin/accounts', label: 'Accounts', icon: Users },
        { href: '/admin/oversight', label: 'Oversight', icon: Activity },
        { href: '/stats', label: 'Public Stats', icon: Award },
      ];
    default:
      return publicItems;
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    notifications,
    theme,
    toggleTheme,
    loginDemo,
    logout,
    resetDemoData,
    toasts,
    dismissToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const isAuthFullBleed = pathname === '/login' || pathname === '/register';
  const navItems = getRoleNavItems(user?.role, user?.status);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <BrandLogo className="h-7 w-auto shrink-0 transition-transform group-hover:scale-[1.03]" />
              <div className="leading-none">
                <span className="font-display text-2xl font-black italic tracking-wide uppercase text-ink block">
                  YallaDawry
                </span>
              </div>
            </Link>

            <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/' &&
                    item.href !== '/player' &&
                    item.href !== '/organizer' &&
                    item.href !== '/sponsor' &&
                    item.href !== '/admin' &&
                    pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'min-h-[40px] px-3 rounded-control text-sm font-medium inline-flex items-center gap-2 transition-colors',
                      active
                        ? 'bg-surface-elevated text-ink'
                        : 'text-ink-muted hover:text-ink hover:bg-surface-elevated/60'
                    )}
                  >
                    <Icon className="w-4 h-4" strokeWidth={2} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="min-h-[38px] px-3 rounded-control border border-line hover:border-line-strong bg-surface text-ink-secondary hover:text-ink text-xs font-medium transition-colors hidden sm:inline-flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" strokeWidth={2} />
              Switch Role
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-w-[40px] min-h-[40px] rounded-control border border-line hover:border-line-strong bg-surface inline-flex items-center justify-center text-ink-secondary hover:text-ink transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={2} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={2} />
              )}
            </button>

            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative min-w-[40px] min-h-[40px] rounded-control border border-line hover:border-line-strong bg-surface inline-flex items-center justify-center text-ink-secondary hover:text-ink transition-colors"
                >
                  <Bell className="w-4 h-4" strokeWidth={2} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-signal-rec" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute end-0 mt-2 w-80 rounded-card border border-line-strong bg-surface shadow-2xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-line">
                      <span className="text-xs font-bold uppercase tracking-wider text-ink">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-ink-muted hover:text-ink"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-ink-muted py-4 text-center">No notifications yet.</p>
                    ) : (
                      <ul className="space-y-2 max-h-72 overflow-y-auto">
                        {notifications.slice(0, 6).map((n) => (
                          <li
                            key={n.id}
                            className="p-2.5 rounded-control bg-surface-elevated border border-line text-xs"
                          >
                            <div className="font-semibold text-ink">{n.title}</div>
                            <p className="text-ink-muted mt-0.5 leading-relaxed">{n.message}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div className="hidden md:flex items-center gap-2 ps-2 border-s border-line">
                <div className="text-end leading-tight">
                  <div className="text-xs font-semibold text-ink">{user.fullName}</div>
                  <div className="text-[11px] text-ink-muted font-medium">
                    {ROLE_LABEL[user.role]}
                    {user.status !== AccountStatus.VERIFIED && ` (${user.status})`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="min-w-[40px] min-h-[40px] rounded-control border border-line hover:border-signal-error/50 text-ink-secondary hover:text-signal-error inline-flex items-center justify-center transition-colors"
                >
                  <LogOut className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="min-h-[40px] px-3.5 rounded-control border border-line-strong text-sm font-semibold text-ink hover:bg-surface-elevated inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" strokeWidth={2} />
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="min-h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-sm font-semibold inline-flex items-center transition-colors"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="lg:hidden min-w-[44px] min-h-[44px] rounded-control border border-line bg-surface inline-flex items-center justify-center text-ink"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-line bg-surface px-4 py-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 rounded-control flex items-center gap-3 text-sm font-medium text-ink hover:bg-surface-elevated"
                >
                  <Icon className="w-4 h-4 text-volt" strokeWidth={2} />
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-3 border-t border-line flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setDemoModalOpen(true);
                }}
                className="min-h-[44px] flex-1 px-3 rounded-control border border-line-pitch bg-volt-soft text-volt text-xs font-semibold"
              >
                Switch Role
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="min-h-[44px] px-4 rounded-control border border-signal-error/40 text-signal-error text-xs font-semibold"
                >
                  Log out
                </button>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-4 rounded-control border border-line-strong text-sm font-semibold inline-flex items-center"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-4 rounded-control bg-volt text-volt-ink text-sm font-bold inline-flex items-center"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {user && user.status !== AccountStatus.VERIFIED && pathname !== '/pending' && (
        <div className="bg-signal-warningSoft border-b border-signal-warning/30 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-signal-warning font-medium">
              Your <strong>{ROLE_LABEL[user.role]}</strong> account is currently{' '}
              <strong>{user.status}</strong>. Role actions unlock once verified by the System Administrator.
            </span>
            <Link href="/pending" className="underline font-semibold text-ink hover:text-volt">
              View verification status
            </Link>
          </div>
        </div>
      )}

      <main className={cn('flex-1', !isAuthFullBleed && 'pb-16')}>{children}</main>

      {!isAuthFullBleed && (
        <footer className="border-t border-line bg-surface/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
            <div>
              <div className="flex items-center gap-2">
                <BrandLogo className="h-5 w-auto shrink-0" />
                <span className="font-display text-lg font-black italic uppercase text-ink">
                  YallaDawry
                </span>
              </div>
              <p className="mt-1">Sports Community & Tournament Management System</p>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/matches" className="hover:text-volt">Matches</Link>
              <Link href="/tournaments" className="hover:text-volt">Tournaments</Link>
              <Link href="/stats" className="hover:text-volt">Rankings</Link>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1 hover:text-volt"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Data
              </button>
            </div>
          </div>
        </footer>
      )}

      <DialogModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="Switch Account"
        subtitle="Sign in immediately as any verified role to test workflows."
      >
        <div className="space-y-3">
          {DEMO_ACCOUNTS.map((acc) => {
            const isCurrent = user?.email === acc.email;
            return (
              <button
                key={acc.email}
                type="button"
                onClick={async () => {
                  const signedIn = await loginDemo(acc.email);
                  setDemoModalOpen(false);
                  if (signedIn) router.push(acc.redirect);
                }}
                className={cn(
                  'w-full text-start p-3.5 rounded-control border transition-colors flex items-center justify-between gap-3',
                  isCurrent
                    ? 'border-volt bg-volt-soft'
                    : 'border-line bg-surface-elevated hover:border-line-pitch'
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-ink">{acc.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-board bg-surface border border-line text-volt font-semibold">
                      {acc.role}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{acc.note}</p>
                </div>
                {isCurrent && <CheckCircle2 className="w-5 h-5 text-volt shrink-0" />}
              </button>
            );
          })}

          <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
            <span className="text-xs text-ink-muted">
              All demo passwords are <code className="text-ink font-mono">demo123</code>
            </span>
            <button
              type="button"
              onClick={async () => {
                await resetDemoData();
                setDemoModalOpen(false);
              }}
              className="min-h-[40px] px-3.5 rounded-control border border-line-strong text-xs font-semibold text-ink hover:border-volt inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Seed Data
            </button>
          </div>
        </div>
      </DialogModal>

      <div
        aria-live="polite"
        className="fixed bottom-4 end-4 z-50 flex flex-col gap-2 w-[min(92vw,360px)] pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto p-3.5 rounded-control border shadow-xl bg-surface flex items-start justify-between gap-3',
              t.tone === 'success' && 'border-signal-success/50',
              t.tone === 'error' && 'border-signal-error/50',
              t.tone === 'info' && 'border-line-strong'
            )}
          >
            <div>
              <div className="text-sm font-semibold text-ink">{t.title}</div>
              {t.description && (
                <div className="text-xs text-ink-muted mt-0.5">{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-ink-muted hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
