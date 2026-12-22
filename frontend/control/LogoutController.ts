// # Actor: System Admin / Registered User (US #2, US #21 Log Out)
// Controller for Use Case #2 (System Admin Log Out) & Use Case #21 (Registered User Log Out)
// Called by: HomeScreen.tsx, ProfileScreen.tsx, AdminDashBoardScreen.tsx
// Entity used: Account.ts
import { logout as firebaseLogout } from '../../services/authServices';
import { Account } from '../entity/Account';

export class LogoutController {
  async logout(accountId = ''): Promise<boolean> {
    try {
      await firebaseLogout();
      await Account.logout(accountId);
      return true;
    } catch {
      return false;
    }
  }
}
