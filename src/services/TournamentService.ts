import { AccountDomain, PlayerDomain } from '../domain/DomainModels';
import {
  PlayerType,
  SKILL_LEVEL_LABEL,
  SkillLevel,
  SponsorshipStatus,
  TournamentFormat,
  TournamentStatus,
  UserRole,
} from '../domain/enums';
import { TournamentEntity, TournamentTeam, UserAccount } from '../domain/types';
import { ScheduleSlotInput } from '../engine/ITournamentFormatStrategy';
import { tournamentEngine } from '../engine/TournamentEngine';
import { storeRepository } from '../repositories/JsonFileRepository';

export interface CreateTournamentInput {
  sponsorshipRequestId: string;
  name: string;
  description: string;
  format: TournamentFormat;
  requiredSkillLevel: SkillLevel;
  maxTeams: number;
  playersPerTeam: number;
  registrationRequirements: string;
  startDate: string;
  endDate: string;
  rules: string;
  teamNames: string[];
  scheduleSlots: ScheduleSlotInput[];
}

export class TournamentService {
  listTournaments(): TournamentEntity[] {
    const store = storeRepository.read();
    return [...store.tournaments].sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  getTournamentById(id: string): TournamentEntity | null {
    const store = storeRepository.read();
    return store.tournaments.find((t) => t.id === id) ?? null;
  }

  createTournament(organizer: UserAccount, input: CreateTournamentInput): TournamentEntity {
    if (!AccountDomain.canUseRoleFeatures(organizer, UserRole.ORGANIZER)) {
      throw new Error('Only a verified Organizer can create tournaments.');
    }

    if (
      input.requiredSkillLevel !== SkillLevel.INTERMEDIATE &&
      input.requiredSkillLevel !== SkillLevel.PROFESSIONAL
    ) {
      throw new Error('Tournaments require Intermediate or Professional minimum skill level.');
    }

    return storeRepository.update((store) => {
      const spon = store.sponsorships.find((s) => s.id === input.sponsorshipRequestId);
      if (!spon) {
        throw new Error('A valid sponsorship request is required to create a tournament.');
      }
      if (spon.status !== SponsorshipStatus.ACCEPTED) {
        throw new Error('You must accept the sponsorship request before creating this tournament.');
      }
      if (spon.organizerId !== organizer.id) {
        throw new Error('This sponsorship request belongs to another organizer.');
      }
      if (spon.linkedTournamentId) {
        throw new Error('A tournament has already been created from this sponsorship request.');
      }

      if (!input.name?.trim() || !input.startDate || !input.endDate || !input.rules?.trim()) {
        throw new Error('Tournament name, dates, and rules are required.');
      }

      const configValidation = tournamentEngine.validateConfiguration(input.format, input.maxTeams);
      if (!configValidation.valid) {
        throw new Error(configValidation.reason);
      }

      const requiredMatches = tournamentEngine.calculateMatchCount(input.format, input.maxTeams);
      if (!input.scheduleSlots || input.scheduleSlots.length < requiredMatches) {
        throw new Error(
          `Provide complete schedule details for all ${requiredMatches} generated matches before publishing.`
        );
      }

      for (let i = 0; i < requiredMatches; i++) {
        const s = input.scheduleSlots[i];
        if (!s.date || !s.startTime || !s.location?.trim() || !s.durationMinutes) {
          throw new Error(`Match #${i + 1} in the schedule is missing date, time, duration, or location.`);
        }
      }

      const tournamentId = `tourn-${Date.now()}`;
      const teams: TournamentTeam[] = Array.from({ length: input.maxTeams }, (_, idx) => {
        const rawName = input.teamNames?.[idx]?.trim() || `Squad ${idx + 1}`;
        const code = rawName
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 3)
          .toUpperCase()
          .padEnd(3, 'X');
        return {
          id: `${tournamentId}-team-${idx + 1}`,
          name: rawName,
          shortCode: code,
          playerIds: [],
          goalkeeperIds: [],
        };
      });

      const { matches, standings } = tournamentEngine.generateSchedule(
        tournamentId,
        input.format,
        teams,
        input.scheduleSlots.slice(0, requiredMatches)
      );

      const tournament: TournamentEntity = {
        id: tournamentId,
        name: input.name.trim(),
        description: input.description?.trim() || 'Official AI-camera recorded community tournament.',
        format: input.format,
        requiredSkillLevel: input.requiredSkillLevel,
        maxTeams: input.maxTeams,
        playersPerTeam: input.playersPerTeam,
        registrationRequirements:
          input.registrationRequirements?.trim() ||
          `Minimum skill: ${SKILL_LEVEL_LABEL[input.requiredSkillLevel]}. One team per player.`,
        startDate: input.startDate,
        endDate: input.endDate,
        prizeAmount: spon.prizeAmount,
        currency: spon.currency,
        sponsorId: spon.sponsorId,
        sponsorName: spon.companyName,
        organizerId: organizer.id,
        organizerName: organizer.fullName,
        sponsorshipRequestId: spon.id,
        rules: input.rules.trim(),
        isAiRecorded: true,
        status: TournamentStatus.UPCOMING,
        teams,
        matches,
        standings,
        createdAt: new Date().toISOString(),
      };

      spon.linkedTournamentId = tournamentId;
      const sponsorUser = store.users.find((u) => u.id === spon.sponsorId);
      if (sponsorUser?.sponsorProfile) {
        sponsorUser.sponsorProfile.tournamentsSponsoredCount += 1;
      }

      store.tournaments.unshift(tournament);
      return tournament;
    });
  }

  registerPlayerForTeam(
    player: UserAccount,
    tournamentId: string,
    teamId: string,
    customTeamName?: string
  ): TournamentEntity {
    if (!AccountDomain.canUseRoleFeatures(player, UserRole.PLAYER) || !player.playerProfile) {
      throw new Error('Only verified Player accounts can register for tournaments.');
    }

    return storeRepository.update((store) => {
      const tournament = store.tournaments.find((t) => t.id === tournamentId);
      if (!tournament) throw new Error('Tournament not found.');
      if (tournament.status === TournamentStatus.COMPLETED) {
        throw new Error('This tournament is already completed.');
      }

      // Mandatory Intermediate or higher skill gate
      const eligible = PlayerDomain.meetsTournamentSkillGate(
        player.playerProfile!.skillLevel,
        tournament.requiredSkillLevel
      );
      if (!eligible) {
        throw new Error(
          `Skill level gate: Your current level is ${SKILL_LEVEL_LABEL[player.playerProfile!.skillLevel]}. Tournaments require Intermediate or higher (this event requires ${SKILL_LEVEL_LABEL[tournament.requiredSkillLevel]}).`
        );
      }

      // Cannot belong to more than one team in the same tournament
      const alreadyInTeam = tournament.teams.find((tm) => tm.playerIds.includes(player.id));
      if (alreadyInTeam) {
        throw new Error(
          `You are already registered with "${alreadyInTeam.name}". Players can only join one team per tournament.`
        );
      }

      const team = tournament.teams.find((tm) => tm.id === teamId);
      if (!team) throw new Error('Selected team was not found.');

      if (team.playerIds.length >= tournament.playersPerTeam) {
        throw new Error(`"${team.name}" is already at full capacity (${tournament.playersPerTeam} players).`);
      }

      team.playerIds.push(player.id);
      if (player.playerProfile!.playerType === PlayerType.GOALKEEPER) {
        team.goalkeeperIds.push(player.id);
      }

      // Allow first captain to customize placeholder team name
      if (customTeamName?.trim() && team.playerIds.length === 1) {
        const clean = customTeamName.trim();
        team.name = clean;
        team.shortCode = clean
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 3)
          .toUpperCase()
          .padEnd(3, 'X');
        for (const m of tournament.matches) {
          if (m.teamAId === team.id) m.teamAName = clean;
          if (m.teamBId === team.id) m.teamBName = clean;
        }
        for (const row of tournament.standings) {
          if (row.teamId === team.id) {
            row.teamName = clean;
            row.shortCode = team.shortCode;
          }
        }
      }

      return tournament;
    });
  }
}

export const tournamentService = new TournamentService();
