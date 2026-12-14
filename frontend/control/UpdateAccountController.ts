// Controller for the Update Account use case.
// Receives the edited details from UpdateAccountPage and asks the Account entity to update.

import { Account, AccountGender } from '../entity/Account';

export class UpdateAccountController {
  // Corresponds to UpdateAccountController.updateAccount(...) : Bool
  // NOTE: accountId is added as the first parameter
  // so the entity knows which account to update.
  // Returns false if the account is not found or the username / email is taken.
  async updateAccount(
    accountId: string,
    username: string,
    email: string,
    dob: Date,
    gender: AccountGender,
    height: number,
    weight: number,
    profileId: string,
  ): Promise<boolean> {
    return Account.updateAccount(
      accountId,
      username,
      email,
      dob,
      gender,
      height,
      weight,
      profileId,
    );
  }
}
