'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Save, Shield, User as UserIcon } from 'lucide-react';
import { PlayerType, UserRole } from '@/domain/enums';
import { cn } from '@/lib/utils';
import { PlayerCard } from '@/components/player/PlayerCard';
import { useApp } from '@/components/providers/AppProvider';

export default function ManagePlayerProfilePage() {
  const { user, isVerifiedRole, refreshSession, pushToast } = useApp();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('22');
  const [city, setCity] = useState('');
  const [kitNumber, setKitNumber] = useState('9');
  const [preferredFoot, setPreferredFoot] = useState<'Right' | 'Left' | 'Both'>('Right');
  const [playerType, setPlayerType] = useState<PlayerType>(PlayerType.PLAYER);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && user.playerProfile) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setAge(String(user.playerProfile.age));
      setCity(user.playerProfile.city);
      setKitNumber(String(user.playerProfile.kitNumber));
      setPreferredFoot(user.playerProfile.preferredFoot);
      setPlayerType(user.playerProfile.playerType);
    }
  }, [user]);

  if (!isVerifiedRole(UserRole.PLAYER) || !user || !user.playerProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="font-display text-3xl font-bold uppercase text-ink">
          Sign in as a verified player
        </h1>
        <Link
          href="/login"
          className="inline-flex items-center min-h-[40px] px-4 rounded-control bg-primary text-primary-ink text-xs font-semibold"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  const previewUser = {
    ...user,
    fullName: fullName || user.fullName,
    phone: phone || user.phone,
    playerProfile: {
      ...user.playerProfile,
      age: Number(age) || user.playerProfile.age,
      city: city || user.playerProfile.city,
      kitNumber: Number(kitNumber) || user.playerProfile.kitNumber,
      preferredFoot,
      playerType,
    },
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/players/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          age: Number(age),
          city,
          kitNumber: Number(kitNumber),
          preferredFoot,
          playerType,
        }),
      });
      if (res.ok) {
        await refreshSession();
        pushToast('Profile saved', 'success', 'Your player card has been updated.');
      } else {
        const d = await res.json();
        pushToast('Update failed', 'error', d.error);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-ink">
            Player profile
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Update your public player details and live collectible card.
          </p>
        </div>

        <Link
          href={`/players/${user.id}`}
          className="min-h-[38px] px-3.5 rounded-control border border-line-strong hover:border-ink text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
        >
          <span>View public profile</span>
          <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 p-6 rounded-card border border-line bg-surface space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-name" className="block text-xs font-medium text-ink-muted mb-1.5">
                Full name
              </label>
              <input
                id="p-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="p-phone" className="block text-xs font-medium text-ink-muted mb-1.5">
                Contact phone
              </label>
              <input
                id="p-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label htmlFor="p-age" className="block text-xs font-medium text-ink-muted mb-1.5">
                Age
              </label>
              <input
                id="p-age"
                type="number"
                min={14}
                max={65}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label htmlFor="p-kit" className="block text-xs font-medium text-ink-muted mb-1.5">
                Kit number (1 to 99)
              </label>
              <input
                id="p-kit"
                type="number"
                min={1}
                max={99}
                value={kitNumber}
                onChange={(e) => setKitNumber(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm tabular-nums text-ink"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-city" className="block text-xs font-medium text-ink-muted mb-1.5">
                Area / City
              </label>
              <input
                id="p-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-ink-muted mb-1.5">
                Preferred foot
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Right', 'Left', 'Both'] as const).map((foot) => (
                  <button
                    key={foot}
                    type="button"
                    onClick={() => setPreferredFoot(foot)}
                    className={cn(
                      'min-h-[44px] rounded-control border text-xs font-semibold transition-colors',
                      preferredFoot === foot
                        ? 'border-primary bg-primary text-primary-ink'
                        : 'border-line-strong bg-surface-elevated text-ink-secondary hover:text-ink'
                    )}
                  >
                    {foot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-ink-muted mb-2">
              Player category
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlayerType(PlayerType.PLAYER)}
                className={cn(
                  'min-h-[44px] rounded-control border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors',
                  playerType === PlayerType.PLAYER
                    ? 'border-primary bg-primary text-primary-ink'
                    : 'border-line-strong bg-surface-elevated text-ink-secondary hover:text-ink'
                )}
              >
                <UserIcon className="w-4 h-4" strokeWidth={2} />
                <span>Player</span>
              </button>
              <button
                type="button"
                onClick={() => setPlayerType(PlayerType.GOALKEEPER)}
                className={cn(
                  'min-h-[44px] rounded-control border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors',
                  playerType === PlayerType.GOALKEEPER
                    ? 'border-primary bg-primary text-primary-ink'
                    : 'border-line-strong bg-surface-elevated text-ink-secondary hover:text-ink'
                )}
              >
                <Shield className="w-4 h-4" strokeWidth={2} />
                <span>Goalkeeper</span>
              </button>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-control bg-primary hover:bg-primary-hover text-primary-ink text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" strokeWidth={2} />
              <span>{saving ? 'Saving...' : 'Save profile'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-medium text-ink-muted">Live player card preview</div>
          <PlayerCard player={previewUser} variant="profile" />
        </div>
      </div>
    </div>
  );
}
