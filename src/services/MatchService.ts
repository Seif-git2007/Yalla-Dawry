import {
  AccountDomain,
  MatchScheduleValidator,
  MatchSlotCalculator,
} from '../domain/DomainModels';
import { MatchStatus, PlayerType, TeamSize, UserRole } from '../domain/enums';
import { MatchEntity, UserAccount } from '../domain/types';
import { storeRepository } from '../repositories/JsonFileRepository';

export interface CreateMatchInput {
  title: string;
  teamSize: TeamSize;
  date: string;
  startTime: string;
  durationMinutes: number;
  location: string;
  area: string;
  regulations: string;
  description: string;
  isAiRecorded: boolean;
}

export class MatchService {
  listMatches(): MatchEntity[] {
    const store = storeRepository.read();
    return [...store.matches].sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
    );
  }

  getMatchById(matchId: string): MatchEntity | null {
    const store = storeRepository.read();
    return store.matches.find((m) => m.id === matchId) ?? null;
  }

  getMatchWithOrganizer(matchId: string): {
    match: MatchEntity;
    organizer: {
      id: string;
      fullName: string;
      organizationName?: string;
      city?: string;
      successfulMatchesCount: number;
      successfulTournamentsCount: number;
    } | null;
  } | null {
    const store = storeRepository.read();
    const match = store.matches.find((m) => m.id === matchId);
    if (!match) return null;
    const orgUser = store.users.find((u) => u.id === match.organizerId);
    return {
      match,
      organizer: orgUser
        ? {
            id: orgUser.id,
            fullName: orgUser.fullName,
            organizationName: orgUser.organizerProfile?.organizationName,
            city: orgUser.organizerProfile?.city,
            successfulMatchesCount: orgUser.organizerProfile?.successfulMatchesCount ?? 0,
            successfulTournamentsCount:
              orgUser.organizerProfile?.successfulTournamentsCount ?? 0,
          }
        : null,
    };
  }

  createMatch(organizer: UserAccount, input: CreateMatchInput): MatchEntity {
    if (!AccountDomain.canUseRoleFeatures(organizer, UserRole.ORGANIZER)) {
      throw new Error('Only a verified Organizer can create and publish matches.');
    }

    const validSizes: TeamSize[] = [5, 6, 7, 8, 9];
    if (!validSizes.includes(input.teamSize)) {
      throw new Error('Team size must be 5, 6, 7, 8, or 9-a-side.');
    }
    if (!input.title?.trim() || !input.date || !input.startTime || !input.location?.trim()) {
      throw new Error('Match title, date, kick-off time, and exact pitch location are required.');
    }
    if (!input.durationMinutes || input.durationMinutes < 30 || input.durationMinutes > 180) {
      throw new Error('Match duration must be between 30 and 180 minutes.');
    }
    if (!input.regulations?.trim() || !input.description?.trim()) {
      throw new Error('Match regulations and description must be filled before publishing.');
    }

    const { totalSpots, requiredGoalkeepers, requiredOutfield } = MatchSlotCalculator.calculate(
      input.teamSize
    );

    return storeRepository.update((store) => {
      const match: MatchEntity = {
        id: `match-${Date.now()}`,
        title: input.title.trim(),
        organizerId: organizer.id,
        organizerName: organizer.fullName,
        teamSize: input.teamSize,
        totalSpots,
        requiredGoalkeepers,
        requiredOutfield,
        date: input.date,
        startTime: input.startTime,
        durationMinutes: Number(input.durationMinutes),
        location: input.location.trim(),
        area: input.area?.trim() || 'Cairo',
        regulations: input.regulations.trim(),
        description: input.description.trim(),
        isAiRecorded: Boolean(input.isAiRecorded),
        status: MatchStatus.OPEN,
        registrations: [],
        createdAt: new Date().toISOString(),
      };

      store.matches.unshift(match);
      return match;
    });
  }

  registerPlayer(
    player: UserAccount,
    matchId: string,
    requestedPosition?: PlayerType,
    preferredTeam?: 'A' | 'B'
  ):
    | { ok: true; match: MatchEntity }
    | {
        ok: false;
        statusCode: number;
        code: string;
        message: string;
        conflictingMatch?: { id: string; title: string; date: string; startTime: string; hoursApart: number };
      } {
    if (!AccountDomain.canUseRoleFeatures(player, UserRole.PLAYER)) {
      return {
        ok: false,
        statusCode: 403,
        code: 'ROLE_REQUIRED',
        message: 'Only verified Player accounts can join matches.',
      };
    }

    return storeRepository.update((store) => {
      const match = store.matches.find((m) => m.id === matchId);
      if (!match) {
        return {
          ok: false,
          statusCode: 404,
          code: 'MATCH_NOT_FOUND',
          message: 'Match not found.',
        };
      }

      if (match.status === MatchStatus.CANCELLED || match.status === MatchStatus.COMPLETED) {
        return {
          ok: false,
          statusCode: 400,
          code: 'MATCH_CLOSED',
          message: 'Registration is closed for this match.',
        };
      }

      if (match.registrations.some((r) => r.playerId === player.id)) {
        return {
          ok: false,
          statusCode: 409,
          code: 'ALREADY_REGISTERED',
          message: 'You already have a spot in this match.',
        };
      }

      const position = requestedPosition ?? player.playerProfile?.playerType ?? PlayerType.PLAYER;
      const gkCount = match.registrations.filter((r) => r.position === PlayerType.GOALKEEPER).length;
      const outfieldCount = match.registrations.filter((r) => r.position === PlayerType.PLAYER).length;

      if (position === PlayerType.GOALKEEPER && gkCount >= match.requiredGoalkeepers) {
        return {
          ok: false,
          statusCode: 409,
          code: 'GK_FULL',
          message:
            'Both goalkeeper spots (2/2) are already taken. Choose another match or switch to an outfield spot if open.',
        };
      }

      if (position === PlayerType.PLAYER && outfieldCount >= match.requiredOutfield) {
        return {
          ok: false,
          statusCode: 409,
          code: 'OUTFIELD_FULL',
          message: `All ${match.requiredOutfield} outfield spots are full for this ${match.teamSize}-a-side match.`,
        };
      }

      // Check overlapping or < 6 hours apart against player's other active matches
      const playerActiveMatches = store.matches.filter(
        (m) =>
          m.id !== match.id &&
          m.status !== MatchStatus.CANCELLED &&
          m.status !== MatchStatus.COMPLETED &&
          m.registrations.some((r) => r.playerId === player.id)
      );

      const conflict = MatchScheduleValidator.checkConflict(match, playerActiveMatches);
      if (!conflict.ok) {
        const cm = conflict.conflictingMatch;
        return {
          ok: false,
          statusCode: 409,
          code: conflict.code,
          message:
            conflict.code === 'MATCH_OVERLAP'
              ? `This match overlaps with "${cm.title}" (${cm.date} at ${cm.startTime}). Leave that match first or pick another kick-off.`
              : `Matches must be at least 6 hours apart. "${cm.title}" kicks off ${conflict.hoursApart}h away (${cm.date} at ${cm.startTime}).`,
          conflictingMatch: {
            id: cm.id,
            title: cm.title,
            date: cm.date,
            startTime: cm.startTime,
            hoursApart: conflict.hoursApart,
          },
        };
      }

      // Respect preferred team from pitch tap if that side still has room; otherwise balance A & B
      const teamACount = match.registrations.filter(
        (r) => r.team === 'A' && r.position === position
      ).length;
      const teamBCount = match.registrations.filter(
        (r) => r.team === 'B' && r.position === position
      ).length;
      const maxPerSide =
        position === PlayerType.GOALKEEPER ? 1 : Math.floor(match.requiredOutfield / 2);

      let assignedTeam: 'A' | 'B' = teamACount <= teamBCount ? 'A' : 'B';
      if (preferredTeam === 'A' && teamACount < maxPerSide) {
        assignedTeam = 'A';
      } else if (preferredTeam === 'B' && teamBCount < maxPerSide) {
        assignedTeam = 'B';
      }

      match.registrations.push({
        playerId: player.id,
        playerName: player.fullName,
        kitNumber: player.playerProfile?.kitNumber ?? 12,
        position,
        team: assignedTeam,
        registeredAt: new Date().toISOString(),
      });

      if (match.registrations.length >= match.totalSpots) {
        match.status = MatchStatus.FULL;
      }

      return { ok: true, match };
    });
  }

  withdrawPlayer(player: UserAccount, matchId: string): MatchEntity {
    return storeRepository.update((store) => {
      const match = store.matches.find((m) => m.id === matchId);
      if (!match) throw new Error('Match not found.');
      if (match.status === MatchStatus.COMPLETED) {
        throw new Error('Cannot leave a completed match.');
      }
      match.registrations = match.registrations.filter((r) => r.playerId !== player.id);
      if (match.status === MatchStatus.FULL && match.registrations.length < match.totalSpots) {
        match.status = MatchStatus.OPEN;
      }
      return match;
    });
  }

  updateOrCancelMatch(
    organizer: UserAccount,
    matchId: string,
    action: 'EDIT' | 'CANCEL',
    patch?: Partial<Pick<MatchEntity, 'title' | 'date' | 'startTime' | 'location' | 'regulations'>>
  ): MatchEntity {
    if (!AccountDomain.canUseRoleFeatures(organizer, UserRole.ORGANIZER)) {
      throw new Error('Only a verified Organizer can edit or cancel matches.');
    }

    return storeRepository.update((store) => {
      const match = store.matches.find((m) => m.id === matchId);
      if (!match) throw new Error('Match not found.');
      if (match.organizerId !== organizer.id) {
        throw new Error('You can only manage matches you created.');
      }

      const now = new Date().toISOString();
      if (action === 'CANCEL') {
        match.status = MatchStatus.CANCELLED;
        for (const reg of match.registrations) {
          store.notifications.unshift({
            id: `notif-${Date.now()}-${reg.playerId}`,
            userId: reg.playerId,
            title: 'Match Cancelled',
            message: `${match.title} (${match.date} at ${match.startTime}) was cancelled by ${organizer.fullName}.`,
            type: 'WARNING',
            createdAt: now,
            read: false,
          });
        }
      } else if (patch) {
        if (patch.title?.trim()) match.title = patch.title.trim();
        if (patch.date) match.date = patch.date;
        if (patch.startTime) match.startTime = patch.startTime;
        if (patch.location?.trim()) match.location = patch.location.trim();
        if (patch.regulations?.trim()) match.regulations = patch.regulations.trim();

        for (const reg of match.registrations) {
          store.notifications.unshift({
            id: `notif-${Date.now()}-${reg.playerId}`,
            userId: reg.playerId,
            title: 'Match Details Updated',
            message: `${match.title} was updated by ${organizer.fullName}. Kick-off: ${match.date} at ${match.startTime} (${match.location}).`,
            type: 'INFO',
            createdAt: now,
            read: false,
          });
        }
      }

      return match;
    });
  }
}

export const matchService = new MatchService();
