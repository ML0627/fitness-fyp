// # Actor: Guest (US #48 Register an Account with PDPA Consent)
// Controller for Use Case #48: Create Account (Guest User)
// Called by: SignUpScreen.tsx
// Entity used: Account.ts
import { Account, ActivityLevel, FitnessGoal, Gender } from '../entity/Account';
import { authErrorMessage, registerWithEmail } from '../../services/authServices';

export type CreateAccountFormData = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  gender?: Gender;
  age?: string;
  height?: string;
  weight?: string;
  fitnessGoal?: FitnessGoal;
  activityLevel?: ActivityLevel;
  pdpaAccepted: boolean;
};

export type CreateAccountErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  gender?: string;
  age?: string;
  height?: string;
  weight?: string;
  fitnessGoal?: string;
  activityLevel?: string;
  pdpaConsent?: string;
  general?: string;
};

export type CreateAccountResult =
  | { ok: true; user: Account }
  | { ok: false; errors: CreateAccountErrors };

export class CreateAccountController {
  // Validate all sign-up inputs and return a new User entity if valid
  createAccount(data: CreateAccountFormData): CreateAccountResult {
    const errors: CreateAccountErrors = {};
    const trimmedName = (data.name || '').trim();
    const trimmedEmail = (data.email || '').trim();
    const password = data.password || '';
    const confirmPassword = data.confirmPassword || '';

    // 1. Check account details
    if (trimmedName === '') {
      errors.name = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (trimmedEmail === '') {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (password === '') {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (confirmPassword === '') {
      errors.confirmPassword = 'Confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    // 2. Check fitness profile values (optional at sign-up; collected in profile setup popup)
    let ageNum: number | undefined;
    if (data.age !== undefined && data.age.trim() !== '') {
      const parsed = Number(data.age);
      if (isNaN(parsed) || parsed < 13 || parsed > 100) {
        errors.age = 'Enter a valid age between 13 and 100.';
      } else {
        ageNum = parsed;
      }
    }

    let heightNum: number | undefined;
    if (data.height !== undefined && data.height.trim() !== '') {
      const parsed = Number(data.height);
      if (isNaN(parsed) || parsed < 80 || parsed > 260) {
        errors.height = 'Height must be between 80cm and 260cm.';
      } else {
        heightNum = parsed;
      }
    }

    let weightNum: number | undefined;
    if (data.weight !== undefined && data.weight.trim() !== '') {
      const parsed = Number(data.weight);
      if (isNaN(parsed) || parsed < 25 || parsed > 350) {
        errors.weight = 'Weight must be between 25kg and 350kg.';
      } else {
        weightNum = parsed;
      }
    }

    // 3. Check PDPA consent
    if (data.pdpaAccepted === false) {
      errors.pdpaConsent =
        'You must acknowledge and agree to the PDPA consent terms before creating an account.';
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors };
    }

    const user = Account.createAccount(trimmedName, trimmedEmail, password, {
      gender: data.gender,
      age: ageNum,
      height: heightNum,
      weight: weightNum,
      fitnessGoal: data.fitnessGoal,
      activityLevel: data.activityLevel,
      pdpaAccepted: true,
      pdpaAcceptedAt: new Date().toISOString(),
      authProvider: 'email',
    });

    console.log('Account registered successfully with PDPA consent', {
      name: user.username,
      email: user.email,
      bmi: user.bmi,
      pdpaAcceptedAt: user.pdpaAcceptedAt,
    });

    return { ok: true, user: user };
  }

  // Validate the form (createAccount), then create the Firebase Auth account
  // and save the profile to Firestore (users/{uid}). Returns the User with the real Firebase uid.
  async register(data: CreateAccountFormData): Promise<CreateAccountResult> {
    const check = this.createAccount(data);
    if (check.ok === false) {
      return check;
    }

    const profilePayload: Record<string, unknown> = {
      name: check.user.username,
      pdpaAcceptedAt: check.user.pdpaAcceptedAt,
    };
    if (check.user.gender !== undefined) profilePayload.gender = check.user.gender;
    if (check.user.age !== undefined) profilePayload.age = check.user.age;
    if (check.user.height !== undefined) profilePayload.height = check.user.height;
    if (check.user.weight !== undefined) profilePayload.weight = check.user.weight;
    if (check.user.fitnessGoal !== undefined) profilePayload.fitnessGoal = check.user.fitnessGoal;
    if (check.user.activityLevel !== undefined) profilePayload.activityLevel = check.user.activityLevel;

    try {
      const fbUser = await registerWithEmail(data.email, data.password, profilePayload);

      check.user.accountId = fbUser.uid;
      return { ok: true, user: check.user };
    } catch (err: unknown) {
      const message = authErrorMessage(err);
      const code = (err as { code?: string })?.code;

      if (code === 'auth/email-already-in-use' || code === 'auth/invalid-email') {
        return { ok: false, errors: { email: message } };
      }
      if (code === 'auth/weak-password') {
        return { ok: false, errors: { password: message } };
      }
      return { ok: false, errors: { general: message } };
    }
  }
}