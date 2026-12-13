import { AccountStatus, UserRole } from '../domain/enums';
import { UserAccount } from '../domain/types';
import { storeRepository } from '../repositories/JsonFileRepository';
import { AuthService } from './AuthService';

export class AdminService {
  listUsers(): Array<Omit<UserAccount, 'password'>> {
    const store = storeRepository.read();
    return store.users.map(AuthService.sanitizeUser);
  }

  verifyUser(
    adminUser: UserAccount,
    targetUserId: string,
    decision: 'APPROVE' | 'REJECT',
    reason?: string
  ): Omit<UserAccount, 'password'> {
    if (adminUser.role !== UserRole.ADMIN || adminUser.status !== AccountStatus.VERIFIED) {
      throw new Error('Only a verified System Administrator can verify accounts.');
    }

    return storeRepository.update((store) => {
      const target = store.users.find((u) => u.id === targetUserId);
      if (!target) {
        throw new Error('Account not found.');
      }
      if (target.id === adminUser.id) {
        throw new Error('You cannot change your own verification status.');
      }

      const now = new Date().toISOString();
      if (decision === 'APPROVE') {
        target.status = AccountStatus.VERIFIED;
        target.verifiedAt = now;
        target.rejectionReason = undefined;
      } else {
        target.status = AccountStatus.REJECTED;
        target.rejectionReason = reason?.trim() || 'Verification details could not be confirmed.';
      }

      store.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: target.id,
        title: decision === 'APPROVE' ? 'Account Verified' : 'Verification Declined',
        message:
          decision === 'APPROVE'
            ? `Your ${target.role} account is now verified. All role features are unlocked.`
            : `Your verification was declined: ${target.rejectionReason}`,
        type: decision === 'APPROVE' ? 'SUCCESS' : 'WARNING',
        createdAt: now,
        read: false,
      });

      return AuthService.sanitizeUser(target);
    });
  }
}

export const adminService = new AdminService();
