// # Actor: System Admin (Search User Accounts)
// Controller for the Search Account use case.
// Receives keywords from SearchAccountPage and asks the Account entity for matches.

import { Account } from '../entity/Account';

export class SearchAccountController {
  // Corresponds to SearchAccountController.searchAccount(string keywords) : list of Account
  async searchAccount(keywords: string): Promise<Account[]> {
    return Account.searchAccount(keywords);
  }
}
