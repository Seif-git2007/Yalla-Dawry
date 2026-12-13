'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Globe, Mail, Phone, Save, Trophy } from 'lucide-react';
import { UserRole } from '@/domain/enums';
import { useApp } from '@/components/providers/AppProvider';

export default function SponsorProfilePage() {
  const { user, isVerifiedRole, pushToast } = useApp();
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [website, setWebsite] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (user?.sponsorProfile) {
      setCompanyName(user.sponsorProfile.companyName);
      setIndustry(user.sponsorProfile.industry);
      setWebsite(user.sponsorProfile.website);
      setPhone(user.phone);
      setDescription(user.sponsorProfile.description);
    }
  }, [user]);

  if (!isVerifiedRole(UserRole.SPONSOR) || !user?.sponsorProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold">Sponsor Access Required</h1>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="pb-5 border-b border-line">
        <h1 className="font-display text-4xl font-bold text-ink">
          Sponsor Profile
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-7 items-start">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pushToast('Sponsor profile saved', 'success', `${companyName} details updated.`);
          }}
          className="lg:col-span-7 p-6 rounded-control border border-line bg-surface space-y-4"
        >
          <div>
            <label htmlFor="sp-co" className="block text-xs font-medium text-ink-muted mb-1.5">
              Sponsor / Brand Name
            </label>
            <input
              id="sp-co"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sp-ind" className="block text-xs font-medium text-ink-muted mb-1.5">
                Industry
              </label>
              <input
                id="sp-ind"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="sp-phone" className="block text-xs font-medium text-ink-muted mb-1.5">
                Contact Phone
              </label>
              <input
                id="sp-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
              />
            </div>
          </div>
          <div>
            <label htmlFor="sp-web" className="block text-xs font-medium text-ink-muted mb-1.5">
              Website
            </label>
            <input
              id="sp-web"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="sp-desc" className="block text-xs font-medium text-ink-muted mb-1.5">
              Brand Bio
            </label>
            <textarea
              id="sp-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-control bg-surface-elevated border border-line-strong text-sm text-ink"
            />
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-control bg-volt text-volt-ink text-sm font-bold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save Sponsor Profile
            </button>
          </div>
        </form>

        <aside className="lg:col-span-5 p-6 rounded-card border border-line-pitch bg-surface space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-board bg-volt text-volt-ink flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                {companyName || user.sponsorProfile.companyName}
              </h2>
              <p className="text-xs text-ink-muted">{industry}</p>
            </div>
          </div>

          <p className="text-sm text-ink-secondary leading-relaxed">{description}</p>

          <div className="p-4 rounded-board bg-surface-elevated border border-line flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
              <Trophy className="w-4 h-4 text-volt" />
              Tournaments Sponsored
            </span>
            <span className="font-display text-3xl font-black tabular-nums text-volt">
              {user.sponsorProfile.tournamentsSponsoredCount}
            </span>
          </div>

          <div className="space-y-2 text-xs text-ink-secondary pt-2 border-t border-line">
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-volt" />
              {user.email}
            </div>
            <div className="flex items-center gap-2 tabular-nums">
              <Phone className="w-3.5 h-3.5 text-volt" />
              {phone}
            </div>
            {website && (
              <div className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-volt" />
                {website}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
