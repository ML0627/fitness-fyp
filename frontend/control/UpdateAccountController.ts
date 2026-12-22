// # Actor: System Admin / Registered User (US #5 Admin Update, US #22 Update Own Account)
// Controller for the Update Account use case.
// Receives the edited details from UpdateAccountPage and asks the Account entity to update.

import { authErrorMessage, updateMyAccount } from '../../services/authServices';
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

export type UpdateMyAccountResult =
  | { ok: true; user: Account; message: string }
  | { ok: false; errors: UpdateAccountErrors; general?: string };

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

  // Member updates their OWN account (UpdateAccountScreen).
  // Validates, then updates Firebase Auth (name / email / password) and the Firestore profile.
  // The existing updateAccount() above is still used by the admin screens.
  async updateMyAccount(user: Account, data: UpdateAccountFormData): Promise<UpdateMyAccountResult> {
    const errors = this.validate(data);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors };
    }

    const name = data.username.trim();
    const email = data.email.trim();
    const height =
      data.height !== undefined && data.height.trim() !== '' ? Number(data.height) : user.height;
    const weight =
      data.weight !== undefined && data.weight.trim() !== '' ? Number(data.weight) : user.weight;

    try {
      const outcome = await updateMyAccount({
        name: name,
        email: email,
        height: height,
        weight: weight,
        currentPassword: data.currentPassword || undefined,
        newPassword: data.newPassword || undefined,
      });

      const updatedUser = new Account({
        accountId: user.accountId,
        // If a verification link was sent, the email has not changed yet
        email: outcome.emailVerificationSent ? user.email : email,
        username: name,
        isLoggedIn: user.isLoggedIn,
        isSuspended: user.isSuspended,
        isProfilePrivate: user.isProfilePrivate,
        gender: user.gender,
        age: user.age,
        height: height,
        weight: weight,
        fitnessGoal: user.fitnessGoal,
        activityLevel: user.activityLevel,
        pdpaAccepted: user.pdpaAccepted,
        pdpaAcceptedAt: user.pdpaAcceptedAt,
        authProvider: user.authProvider,
      });

      const message = outcome.emailVerificationSent
        ? 'Account updated. We sent a verification link to ' + email +
          '. Your email changes once you confirm it.'
        : 'Account updated successfully.';

      return { ok: true, user: updatedUser, message: message };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;

      if (code === 'app/current-password-required') {
        return {
          ok: false,
          errors: { currentPassword: 'Enter your current password to change your email or password.' },
        };
      }
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        return { ok: false, errors: { currentPassword: 'Current password is incorrect.' } };
      }
      if (code === 'auth/weak-password') {
        return { ok: false, errors: { newPassword: 'New password is too weak.' } };
      }
      if (code === 'auth/email-already-in-use' || code === 'auth/invalid-email') {
        return { ok: false, errors: { email: authErrorMessage(err) } };
      }
      return { ok: false, errors: {}, general: authErrorMessage(err) };
    }
  }
}
