import { cookies } from 'next/headers';
import { AccountStatus, PlayerType, SkillLevel, UserRole } from '../domain/enums';
import { UserAccount } from '../domain/types';
import { storeRepository } from '../repositories/JsonFileRepository';

export const SESSION_COOKIE_NAME = 'pitchdeck_session_uid';

export interface RegisterUserInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  age?: number;
  playerType?: PlayerType;
  organizationName?: string;
  companyName?: string;
  city?: string;
}

export class AuthService {
  static sanitizeUser(user: UserAccount): Omit<UserAccount, 'password'> {
    const { password: _removed, ...safe } = user;
    return safe;
  }

  async getSessionUser(): Promise<UserAccount | null> {
    const cookieStore = await cookies();
    const uid = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!uid) return null;
    const store = storeRepository.read();
    return store.users.find((u) => u.id === uid) ?? null;
  }

  register(input: RegisterUserInput): { user: Omit<UserAccount, 'password'> } {
    if (!input.fullName?.trim() || !input.email?.trim() || !input.password?.trim() || !input.phone?.trim()) {
      throw new Error('Full name, email, password, and phone number are required.');
    }

    if (!Object.values(UserRole).includes(input.role)) {
      throw new Error('Every account must select exactly one valid role.');
    }

    const normalizedEmail = input.email.trim().toLowerCase();

    return storeRepository.update((store) => {
      if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        throw new Error('An account with this email already exists. Try signing in instead.');
      }

      const id = `usr-${Date.now()}`;
      const now = new Date().toISOString();

      const newUser: UserAccount = {
        id,
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        password: input.password,
        phone: input.phone.trim(),
        role: input.role,
        status: AccountStatus.PENDING,
        createdAt: now,
      };

      if (input.role === UserRole.PLAYER) {
        const emptyStats = {
          matchesPlayed: 0,
          goals: 0,
          assists: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          winLossRatio: 0,
          winPercentage: 0,
          saves: 0,
          goalsConceded: 0,
        };
        newUser.playerProfile = {
          kitNumber: Math.floor(Math.random() * 88) + 11,
          age: input.age && input.age >= 14 ? input.age : 21,
          playerType: input.playerType === PlayerType.GOALKEEPER ? PlayerType.GOALKEEPER : PlayerType.PLAYER,
          skillLevel: SkillLevel.BEGINNER,
          overallRank: store.users.filter((u) => u.role === UserRole.PLAYER).length + 1,
          potmAwards: 0,
          city: input.city?.trim() || 'Cairo',
          preferredFoot: 'Right',
          monthlyStats: { ...emptyStats },
          allTimeStats: { ...emptyStats },
        };
      } else if (input.role === UserRole.ORGANIZER) {
        newUser.organizerProfile = {
          organizationName: input.organizationName?.trim() || `${input.fullName.trim()} Pitch Ops`,
          city: input.city?.trim() || 'Cairo',
          successfulMatchesCount: 0,
          successfulTournamentsCount: 0,
        };
      } else if (input.role === UserRole.SPONSOR) {
        newUser.sponsorProfile = {
          companyName: input.companyName?.trim() || `${input.fullName.trim()} Group`,
          industry: 'Sports & Community',
          website: '',
          description: 'Community football tournament sponsor.',
          tournamentsSponsoredCount: 0,
        };
      }

      store.users.unshift(newUser);
      store.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: 'usr-admin-1',
        title: 'New Account Pending Verification',
        message: `${newUser.fullName} registered as ${newUser.role} and is awaiting verification.`,
        type: 'WARNING',
        createdAt: now,
        read: false,
      });

      return { user: AuthService.sanitizeUser(newUser) };
    });
  }

  login(email: string, password: string): Omit<UserAccount, 'password'> {
    const normalized = email.trim().toLowerCase();
    const store = storeRepository.read();
    const user = store.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || user.password !== password) {
      throw new Error('Incorrect email or password. Check your credentials and try again.');
    }
    return AuthService.sanitizeUser(user);
  }
}

export const authService = new AuthService();
