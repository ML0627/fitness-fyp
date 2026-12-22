// # Actor: System Admin (Suspend User Account)
// Controller for the Suspend Account use case.
// Receives an accountId from AccountViewPage and asks the Account entity to suspend it.

import { Account } from '../entity/Account';

export class SuspendAccountController {
  // Corresponds to SuspendAccountController.suspendAccount(string accountId) : bool
  async suspendAccount(accountId: string): Promise<boolean> {
    return Account.suspendAccount(accountId);
  }
}
