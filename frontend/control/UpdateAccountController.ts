// Controller for the Update Account use case.
// Receives the edited details from UpdateAccountPage and asks the Account entity to update.

import { Account, AccountGender } from '../entity/Account';

export type UpdateAccountFormData = {
  username: string;
  email: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  weight?: string;
  height?: string;
};

export type UpdateAccountErrors = {
  username?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  weight?: string;
  height?: string;
};

export class UpdateAccountController {
  validate(data: UpdateAccountFormData): UpdateAccountErrors {
    const errors: UpdateAccountErrors = {};
    const trimmedUsername = (data.username || '').trim();
    const trimmedEmail = (data.email || '').trim();
    const currentPassword = data.currentPassword || '';
    const newPassword = data.newPassword || '';
    const confirmPassword = data.confirmPassword || '';

    if (!trimmedUsername) {
      errors.username = 'Username is required.';
    } else if (trimmedUsername.length < 2) {
      errors.username = 'Username must be at least 2 characters.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    // Password change validation (only required if user starts filling any password field)
    const isChangingPassword =
      currentPassword.length > 0 || newPassword.length > 0 || confirmPassword.length > 0;

    if (isChangingPassword) {
      if (!currentPassword) {
        errors.currentPassword = 'Current password is required to change your password.';
      }

      if (!newPassword) {
        errors.newPassword = 'New password is required.';
      } else if (newPassword.length < 8) {
        errors.newPassword = 'New password must be at least 8 characters.';
      } else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
        errors.newPassword = 'New password must include at least one letter and one number.';
      } else if (currentPassword && newPassword === currentPassword) {
        errors.newPassword = 'New password must be different from your current password.';
      }

      if (!confirmPassword) {
        errors.confirmPassword = 'Please confirm your new password.';
      } else if (newPassword !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    }

    if (data.weight !== undefined && data.weight.trim() !== '') {
      const weightNum = Number(data.weight);
      if (isNaN(weightNum) || weightNum < 25 || weightNum > 350) {
        errors.weight = 'Weight must be between 25kg and 350kg.';
      }
    }

    if (data.height !== undefined && data.height.trim() !== '') {
      const heightNum = Number(data.height);
      if (isNaN(heightNum) || heightNum < 80 || heightNum > 260) {
        errors.height = 'Height must be between 80cm and 260cm.';
      }
    }

    return errors;
  }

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
    currentPassword?: string,
    newPassword?: string,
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
      currentPassword,
      newPassword,
    );
  }
}
