'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { AccountStatus, UserRole } from '@/domain/enums';
import { useApp } from '@/components/providers/AppProvider';

function getRoleHome(role: UserRole, status: AccountStatus): string {
  if (status !== AccountStatus.VERIFIED) return '/pending';
  switch (role) {
    case UserRole.PLAYER:
      return '/player';
    case UserRole.ORGANIZER:
      return '/organizer';
    case UserRole.SPONSOR:
      return '/sponsor';
    case UserRole.ADMIN:
      return '/admin';
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession, pushToast } = useApp();

  const [email, setEmail] = useState('omar@pitchdeck.eg');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed.');
        return;
      }
      const user = await refreshSession();
      if (user) {
        pushToast(`Welcome back, ${user.fullName}`, 'success');
        router.push(getRoleHome(user.role, user.status));
      }
    } catch {
      setError('Could not reach the authentication service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] relative overflow-hidden bg-[#0e0f11] text-[#f3f4f6] flex items-center">
      <img
        src="/images/hero-trophy.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-left opacity-35 grayscale contrast-125 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0e0f11]/55 via-[#0e0f11]/85 to-[#0e0f11]"
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 hidden lg:block">
          <h1 className="font-display font-black italic uppercase leading-[0.86] tracking-tight text-[clamp(4rem,6.5vw,6.25rem)]">
            <span className="block text-[#f3f4f6]">FOOTBALL</span>
            <span className="block text-[#beee38]">TOURNAMENTS</span>
          </h1>
          <p className="mt-5 text-sm text-[#b2b8c2] max-w-[40ch] leading-relaxed">
            Sign in to join matches, manage schedules, and track your career stats.
          </p>
        </div>

        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-md rounded-card border border-white/12 bg-[#16181b]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
            <div className="px-7 py-5 bg-[#1e2126] border-b border-white/10">
              <p className="text-xs font-medium text-[#b2b8c2]">Welcome back</p>
              <h2 className="font-display text-3xl font-bold text-[#f3f4f6] mt-0.5">
                Log In
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-7 space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#b9c1b0] mb-2"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#848e7b] absolute start-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@pitchdeck.eg"
                    className="w-full min-h-[46px] ps-10 pe-4 rounded-pill bg-[#171e14] border border-[#f2f4ec]/15 focus:border-[#b8e92d] text-sm text-[#f2f4ec] placeholder:text-[#6f7867] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#b9c1b0] mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#848e7b] absolute start-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[46px] ps-10 pe-4 rounded-pill bg-[#171e14] border border-[#f2f4ec]/15 focus:border-[#b8e92d] text-sm text-[#f2f4ec] placeholder:text-[#6f7867] transition-colors"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-control bg-[#ef4444]/15 border border-[#ef4444]/40 text-xs text-[#fca5a5] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-control bg-[#beee38] hover:bg-[#cdf55c] text-[#0e0f11] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Log In'}
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </button>

              <div className="pt-4 border-t border-[#f2f4ec]/10">
                <p className="text-[11px] uppercase tracking-wider text-[#848e7b] font-semibold mb-2.5">
                  Demo credentials (password: demo123)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Player (Pro)', email: 'omar@pitchdeck.eg' },
                    { label: 'Organizer', email: 'karim@pitchdeck.eg' },
                    { label: 'Sponsor', email: 'nile@pitchdeck.eg' },
                    { label: 'System Admin', email: 'admin@pitchdeck.eg' },
                  ].map((d) => (
                    <button
                      key={d.email}
                      type="button"
                      onClick={() => {
                        setEmail(d.email);
                        setPassword('demo123');
                      }}
                      className="min-h-[36px] px-3 rounded-control border border-[#f2f4ec]/12 hover:border-[#b8e92d]/50 bg-[#171e14] text-xs font-medium text-[#c4cbbd] hover:text-[#b8e92d] text-start transition-colors"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 text-center text-sm text-[#9ea595]">
                Don&apos;t have an account yet?{' '}
                <Link href="/register" className="text-[#b8e92d] font-semibold hover:underline">
                  Register now
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
