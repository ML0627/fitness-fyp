// # Actor: System Admin (Create User Account)
// Controller for the Create Account use case.
// Receives the form values from CreateAccountPage and asks the Account entity to register.

import { Account, AccountGender } from '../entity/Account';

export class CreateAccountController {
  // Corresponds to CreateAccountController.registerAccount(...) : Bool
  // Returns false if the username or email already exists.
  async registerAccount(
    username: string,
    email: string,
    password: string,
    dob: Date,
    gender: AccountGender,
    height: number,
    weight: number,
    profileId: string,
  ): Promise<boolean> {
    return Account.registerAccount(
      username,
      email,
      password,
      dob,
      gender,
      height,
      weight,
      profileId,
    );
  }
}
