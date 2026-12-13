'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Check, Shield, User as UserIcon } from 'lucide-react';
import { PlayerType, UserRole } from '@/domain/enums';
import { cn } from '@/lib/utils';
import { useApp } from '@/components/providers/AppProvider';

const ROLE_OPTIONS = [
  { value: UserRole.PLAYER, label: 'Player', desc: 'Join matches, tournaments & track stats' },
  { value: UserRole.ORGANIZER, label: 'Organizer', desc: 'Host matches, schedules & tournaments' },
  { value: UserRole.SPONSOR, label: 'Sponsor', desc: 'Fund tournaments & scout players' },
  { value: UserRole.ADMIN, label: 'System Admin', desc: 'Verify accounts & oversee platform' },
];

export default function RegisterPage() {
  const router = useRouter();
  const { refreshSession, pushToast } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.PLAYER);
  const [playerType, setPlayerType] = useState<PlayerType>(PlayerType.PLAYER);
  const [age, setAge] = useState('22');
  const [orgName, setOrgName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          password,
          phone,
          role,
          age: Number(age),
          playerType,
          organizationName: orgName,
          companyName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete registration.');
        return;
      }
      await refreshSession();
      pushToast('Registration submitted', 'success', 'Pending System Administrator verification.');
      router.push('/pending');
    } catch {
      setError('Could not connect to registration service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] relative overflow-hidden bg-[#0e0f11] text-[#f3f4f6] flex items-center justify-center px-4 py-12">
      <img
        src="/images/goal-net.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-25 grayscale pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0e0f11]/60 via-[#0e0f11]/80 to-[#0e0f11]"
      />

      <div className="relative z-10 w-full max-w-2xl">
        <div className="ticket-stub shadow-2xl">
          <div className="bg-[#16181b] p-6 sm:p-10">
            <div className="text-center pb-6 border-b border-dashed border-white/15">
              <h1 className="font-display text-5xl font-black italic uppercase tracking-wider text-[#beee38] leading-none">
                REGISTER
              </h1>
              <p className="text-xs sm:text-sm text-[#b2b8c2] mt-2">
                Select one account role. New accounts require administrator approval.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Seif El-Din"
                    className="w-full min-h-[46px] px-4 rounded-pill bg-[#0d120b]/90 border border-[#f2f4ec]/18 focus:border-[#b8e92d] text-sm text-[#f2f4ec] placeholder:text-[#6f7867]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-1.5">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[46px] px-4 rounded-pill bg-[#0d120b]/90 border border-[#f2f4ec]/18 focus:border-[#b8e92d] text-sm text-[#f2f4ec] placeholder:text-[#6f7867]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-1.5">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[46px] px-4 rounded-pill bg-[#0d120b]/90 border border-[#f2f4ec]/18 focus:border-[#b8e92d] text-sm text-[#f2f4ec] placeholder:text-[#6f7867]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+20 100 000 0000"
                    className="w-full min-h-[46px] px-4 rounded-pill bg-[#0d120b]/90 border border-[#f2f4ec]/18 focus:border-[#b8e92d] text-sm text-[#f2f4ec] placeholder:text-[#6f7867]"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="text-xs font-bold uppercase tracking-wider text-[#b8e92d] mb-3">
                  Choose exactly one role
                </legend>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {ROLE_OPTIONS.map((opt) => {
                    const selected = role === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={cn(
                          'cursor-pointer p-3.5 rounded-control border transition-colors flex items-start gap-3',
                          selected
                            ? 'border-white/50 bg-white/[0.06]'
                            : 'border-white/10 bg-[#1e2126]/60 hover:border-white/25'
                        )}
                      >
                        <input
                          type="radio"
                          name="account-role"
                          value={opt.value}
                          checked={selected}
                          onChange={() => setRole(opt.value)}
                          className="sr-only"
                        />
                        <span
                          className={cn(
                            'mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                            selected
                              ? 'border-[#b8e92d] bg-[#b8e92d] text-[#070b06]'
                              : 'border-[#848e7b]'
                          )}
                        >
                          {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-[#f2f4ec]">{opt.label}</div>
                          <div className="text-xs text-[#9ea595] mt-0.5">{opt.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {role === UserRole.PLAYER && (
                <div className="p-4 rounded-control bg-[#0d120b]/80 border border-[#f2f4ec]/12 grid sm:grid-cols-2 gap-4">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-2">
                      Position
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPlayerType(PlayerType.PLAYER)}
                        className={cn(
                          'min-h-[42px] px-3 rounded-control border text-xs font-bold inline-flex items-center justify-center gap-1.5',
                          playerType === PlayerType.PLAYER
                            ? 'border-[#b8e92d] bg-[#b8e92d] text-[#070b06]'
                            : 'border-[#f2f4ec]/15 text-[#c4cbbd]'
                        )}
                      >
                        <UserIcon className="w-3.5 h-3.5" />
                        Player
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlayerType(PlayerType.GOALKEEPER)}
                        className={cn(
                          'min-h-[42px] px-3 rounded-control border text-xs font-bold inline-flex items-center justify-center gap-1.5',
                          playerType === PlayerType.GOALKEEPER
                            ? 'border-[#b8e92d] bg-[#b8e92d] text-[#070b06]'
                            : 'border-[#f2f4ec]/15 text-[#c4cbbd]'
                        )}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        Goalkeeper
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reg-age" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-2">
                      Age
                    </label>
                    <input
                      id="reg-age"
                      type="number"
                      min={14}
                      max={65}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 rounded-control bg-[#171e14] border border-[#f2f4ec]/18 text-sm tabular-nums text-[#f2f4ec]"
                    />
                  </div>
                </div>
              )}

              {role === UserRole.ORGANIZER && (
                <div>
                  <label htmlFor="reg-org" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-1.5">
                    Pitch Collective / Organization Name
                  </label>
                  <input
                    id="reg-org"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. Zamalek Pitch Nights"
                    className="w-full min-h-[44px] px-4 rounded-pill bg-[#0d120b]/90 border border-[#f2f4ec]/18 text-sm text-[#f2f4ec]"
                  />
                </div>
              )}

              {role === UserRole.SPONSOR && (
                <div>
                  <label htmlFor="reg-company" className="block text-xs font-semibold uppercase tracking-wider text-[#c4cbbd] mb-1.5">
                    Sponsor Brand / Company Name
                  </label>
                  <input
                    id="reg-company"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Cairo Sports Gear"
                    className="w-full min-h-[44px] px-4 rounded-pill bg-[#0d120b]/90 border border-[#f2f4ec]/18 text-sm text-[#f2f4ec]"
                  />
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-control bg-[#ef4444]/15 border border-[#ef4444]/40 text-xs text-[#fca5a5] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs text-[#9ea595]">
                  Already registered?{' '}
                  <Link href="/login" className="text-[#b8e92d] font-semibold hover:underline">
                    Log in
                  </Link>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto min-h-[48px] px-9 rounded-pill bg-[#b8e92d] hover:bg-[#c9f44d] text-[#070b06] font-display text-2xl font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Register'}
                  <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
