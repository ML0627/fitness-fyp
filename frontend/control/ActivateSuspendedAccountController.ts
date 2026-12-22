// # Actor: System Admin (Activate Suspended Account)
// Controller for the Activate Suspended Account use case.
// Receives an accountId from AccountViewPage and asks the Account entity to activate it.

import { Account } from '../entity/Account';

export class ActivateSuspendedAccountController {
  // Corresponds to ActivateSuspendedAccountController.activateAccount(string accountId) : bool
  async activateAccount(accountId: string): Promise<boolean> {
    return Account.activateAccount(accountId);
  }
}
