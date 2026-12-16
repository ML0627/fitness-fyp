// Controller for Use Case #43: Create Account (Guest User)
// Called by: SignUpScreen.tsx
// Entity used: User.ts
import { ActivityLevel, FitnessGoal, Gender, User } from '../entity/User';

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
  | { ok: true; user: User }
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

    // 2. Check fitness profile values
    if (!data.gender) {
      errors.gender = 'Please select your gender.';
    }

    const ageNum = Number(data.age);
    if (!data.age || isNaN(ageNum)) {
      errors.age = 'Age is required.';
    } else if (ageNum < 13 || ageNum > 100) {
      errors.age = 'Enter a valid age between 13 and 100.';
    }

    const heightNum = Number(data.height);
    if (!data.height || isNaN(heightNum)) {
      errors.height = 'Height is required.';
    } else if (heightNum < 80 || heightNum > 260) {
      errors.height = 'Height must be between 80cm and 260cm.';
    }

    const weightNum = Number(data.weight);
    if (!data.weight || isNaN(weightNum)) {
      errors.weight = 'Weight is required.';
    } else if (weightNum < 25 || weightNum > 350) {
      errors.weight = 'Weight must be between 25kg and 350kg.';
    }

    if (!data.fitnessGoal) {
      errors.fitnessGoal = 'Select a primary fitness goal.';
    }

    if (!data.activityLevel) {
      errors.activityLevel = 'Select your current activity level.';
    }

    // 3. Check PDPA consent
    if (data.pdpaAccepted === false) {
      errors.pdpaConsent =
        'You must acknowledge and agree to the PDPA consent terms before creating an account.';
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors };
    }

    const user = new User({
      email: trimmedEmail,
      name: trimmedName,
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
      name: user.name,
      email: user.email,
      bmi: user.bmi,
      pdpaAcceptedAt: user.pdpaAcceptedAt,
    });

    return { ok: true, user: user };
  }
}

