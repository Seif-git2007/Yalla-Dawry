import { AccountDomain } from '../domain/DomainModels';
import { SponsorshipStatus, UserRole } from '../domain/enums';
import { SponsorshipRequest, UserAccount } from '../domain/types';
import { storeRepository } from '../repositories/JsonFileRepository';

export class SponsorshipService {
  listRequests(): SponsorshipRequest[] {
    const store = storeRepository.read();
    return [...store.sponsorships].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  createRequest(
    sponsor: UserAccount,
    input: {
      organizerId: string;
      proposedTitle: string;
      prizeAmount: number;
      notes: string;
    }
  ): SponsorshipRequest {
    if (!AccountDomain.canUseRoleFeatures(sponsor, UserRole.SPONSOR)) {
      throw new Error('Only a verified Sponsor can submit tournament sponsorship requests.');
    }
    if (!input.proposedTitle?.trim() || !input.prizeAmount || input.prizeAmount < 1000) {
      throw new Error('Provide a tournament title and a prize amount of at least 1,000 EGP.');
    }

    return storeRepository.update((store) => {
      const organizer = store.users.find(
        (u) => u.id === input.organizerId && u.role === UserRole.ORGANIZER
      );
      if (!organizer) {
        throw new Error('Selected Organizer was not found.');
      }

      const now = new Date().toISOString();
      const request: SponsorshipRequest = {
        id: `spon-req-${Date.now()}`,
        sponsorId: sponsor.id,
        sponsorName: sponsor.fullName,
        companyName: sponsor.sponsorProfile?.companyName || sponsor.fullName,
        organizerId: organizer.id,
        organizerName: organizer.fullName,
        proposedTitle: input.proposedTitle.trim(),
        prizeAmount: Number(input.prizeAmount),
        currency: 'EGP',
        notes: input.notes?.trim() || 'Proposed community tournament sponsorship.',
        status: SponsorshipStatus.PENDING,
        createdAt: now,
      };

      store.sponsorships.unshift(request);
      store.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: organizer.id,
        title: 'New Sponsorship Proposal',
        message: `${request.companyName} proposed ${request.prizeAmount.toLocaleString()} EGP for "${request.proposedTitle}".`,
        type: 'INFO',
        createdAt: now,
        read: false,
      });

      return request;
    });
  }

  respondToRequest(
    organizer: UserAccount,
    requestId: string,
    decision: 'ACCEPT' | 'REJECT'
  ): SponsorshipRequest {
    if (!AccountDomain.canUseRoleFeatures(organizer, UserRole.ORGANIZER)) {
      throw new Error('Only a verified Organizer can accept or reject sponsorship requests.');
    }

    return storeRepository.update((store) => {
      const req = store.sponsorships.find((s) => s.id === requestId);
      if (!req) throw new Error('Sponsorship request not found.');
      if (req.organizerId !== organizer.id) {
        throw new Error('You can only respond to sponsorship requests addressed to you.');
      }
      if (req.status !== SponsorshipStatus.PENDING) {
        throw new Error('This sponsorship request has already been answered.');
      }

      const now = new Date().toISOString();
      req.status =
        decision === 'ACCEPT' ? SponsorshipStatus.ACCEPTED : SponsorshipStatus.REJECTED;
      req.respondedAt = now;

      store.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: req.sponsorId,
        title:
          decision === 'ACCEPT'
            ? 'Sponsorship Proposal Accepted'
            : 'Sponsorship Proposal Declined',
        message:
          decision === 'ACCEPT'
            ? `${organizer.fullName} accepted "${req.proposedTitle}" (${req.prizeAmount.toLocaleString()} EGP) and can now publish the tournament.`
            : `${organizer.fullName} declined the proposal for "${req.proposedTitle}".`,
        type: decision === 'ACCEPT' ? 'SUCCESS' : 'WARNING',
        createdAt: now,
        read: false,
      });

      return req;
    });
  }
}

export const sponsorshipService = new SponsorshipService();
