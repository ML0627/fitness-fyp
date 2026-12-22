// # Actor: System Admin (System Admin Log In — Account.role === 'admin')
// Credentials are checked by Flask; admin account check uses Profile.isAdmin.

import { Account } from '../entity/Account';
import { Profile } from '../entity/Profile';

export type AdminLoginResult =
  | { ok: true; account: Account }
  | { ok: false; reason: 'invalid' | 'suspended' | 'not_admin' | 'unreachable' };

export class AdminLoginController {
  async loginAdmin(email: string, password: string): Promise<AdminLoginResult> {
    try {
      const login = await Account.login(email, password);
      if (!login) return { ok: false, reason: 'invalid' };
      if (login.account.isSuspended) return { ok: false, reason: 'suspended' };

      const profile = await Profile.retrieveProfileById(login.account.profileId);
      if (!profile || !profile.isAdmin) return { ok: false, reason: 'not_admin' };

      return { ok: true, account: login.account };
    } catch {
      // Flask not running / network error / server error
      return { ok: false, reason: 'unreachable' };
    }
  }
}
