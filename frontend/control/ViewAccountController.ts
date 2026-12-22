// # Actor: System Admin (View User Account)
// Controller for the View Account use case.
// Receives an accountId from the boundary and asks the Account entity for the account.

import { Account } from '../entity/Account';

export class ViewAccountController {
  // Corresponds to ViewAccountController.retrieveAccountById(string accountId) : Account
  // Returns null when no account has that id.
  async retrieveAccountById(accountId: string): Promise<Account | null> {
    return Account.retrieveAccountById(accountId);
  }
}
