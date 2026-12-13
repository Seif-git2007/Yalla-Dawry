'use client';

import React, { useEffect, useState } from 'react';
import { Mail, MessageSquare, Phone, Search, Send } from 'lucide-react';
import { AccountStatus, PlayerType, SkillLevel, UserRole } from '@/domain/enums';
import { UserAccount } from '@/domain/types';
import { PlayerCard } from '@/components/player/PlayerCard';
import { DialogModal } from '@/components/ui/DialogModal';
import { useApp } from '@/components/providers/AppProvider';

type SafePlayer = Omit<UserAccount, 'password'>;

export default function SponsorDiscoverPlayersPage() {
  const { pushToast } = useApp();
  const [players, setPlayers] = useState<SafePlayer[]>([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | PlayerType>('ALL');
  const [skillFilter, setSkillFilter] = useState<'ALL' | SkillLevel>('ALL');
  const [contactTarget, setContactTarget] = useState<SafePlayer | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    fetch('/api/admin/users', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const list = (d.users ?? []).filter(
          (u: SafePlayer) =>
            u.role === UserRole.PLAYER &&
            u.status === AccountStatus.VERIFIED &&
            u.playerProfile
        );
        setPlayers(list);
      });
  }, []);

  const filtered = players.filter((p) => {
    if (query.trim() && !p.fullName.toLowerCase().includes(query.toLowerCase())) return false;
    if (typeFilter !== 'ALL' && p.playerProfile?.playerType !== typeFilter) return false;
    if (skillFilter !== 'ALL' && p.playerProfile?.skillLevel !== skillFilter) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="pb-5 border-b border-line">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-ink">
          Discover Players
        </h1>
      </div>

      {/* Filter Bar */}
      <div className="grid sm:grid-cols-3 gap-3 p-4 rounded-control border border-line bg-surface">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search players by name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player name..."
            className="w-full min-h-[44px] ps-10 pe-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
          />
        </div>
        <select
          aria-label="Filter by player type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | PlayerType)}
          className="min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
        >
          <option value="ALL">All positions (Player & Goalkeeper)</option>
          <option value={PlayerType.PLAYER}>Regular Players</option>
          <option value={PlayerType.GOALKEEPER}>Goalkeepers</option>
        </select>
        <select
          aria-label="Filter by skill level"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value as 'ALL' | SkillLevel)}
          className="min-h-[44px] px-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
        >
          <option value="ALL">All skill levels</option>
          <option value={SkillLevel.PROFESSIONAL}>Professional</option>
          <option value={SkillLevel.INTERMEDIATE}>Intermediate</option>
          <option value={SkillLevel.AMATEUR}>Amateur</option>
          <option value={SkillLevel.BEGINNER}>Beginner</option>
        </select>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p) => (
          <PlayerCard
            key={p.id}
            player={p}
            variant="tile"
            actionSlot={
              <button
                type="button"
                onClick={() => setContactTarget(p)}
                className="min-h-[34px] px-3 rounded-control bg-volt-soft border border-volt/35 hover:bg-volt hover:text-volt-ink text-volt text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Contact
              </button>
            }
          />
        ))}
      </div>

      <DialogModal
        open={Boolean(contactTarget)}
        onClose={() => setContactTarget(null)}
        title={contactTarget ? `Contact ${contactTarget.fullName}` : 'Contact Player'}
        subtitle="Direct sponsor outreach"
      >
        {contactTarget && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-board bg-surface-elevated border border-line space-y-1.5 text-sm">
              <div className="flex items-center gap-2 text-ink">
                <Mail className="w-4 h-4 text-volt" />
                {contactTarget.email}
              </div>
              <div className="flex items-center gap-2 text-ink tabular-nums">
                <Phone className="w-4 h-4 text-volt" />
                {contactTarget.phone}
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                pushToast('Message sent', 'success', `Contacted ${contactTarget.fullName}.`);
                setContactTarget(null);
                setNote('');
              }}
              className="space-y-4"
            >
              <textarea
                required
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Introduce your sponsorship offer or trial invitation..."
                className="w-full p-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setContactTarget(null)}
                  className="min-h-[42px] px-4 rounded-control border border-line-strong text-sm font-semibold text-ink-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-control bg-volt text-volt-ink text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Send Outreach
                </button>
              </div>
            </form>
          </div>
        )}
      </DialogModal>
    </div>
  );
}
