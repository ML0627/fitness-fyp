// Controller for Use Case #20: Log In (Registered User)
// Called by: LoginScreen.tsx
// Entity used: User.ts
import { User } from '../entity/User';

export type LoginErrors = {
  email?: string;
  password?: string;
  general?: string;
};

export type LoginResult =
  | { ok: true; user: User }
  | { ok: false; errors: LoginErrors };

export class LoginController {
  // Check email + password and return a User object if valid
  login(email: string, password: string): LoginResult {
    const errors: LoginErrors = {};
    const trimmedEmail = email.trim();

    if (trimmedEmail === '') {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (password === '') {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors };
    }

    const emailFront = trimmedEmail.split('@')[0];
    const displayName = emailFront.charAt(0).toUpperCase() + emailFront.slice(1);

    const user = new User({
      email: trimmedEmail,
      name: displayName,
      authProvider: 'email',
      pdpaAccepted: true,
      fitnessGoal: 'stay_fit',
      activityLevel: 'moderately_active',
      height: 175,
      weight: 70,
    });

    console.log('Login successful', { email: user.email, provider: user.authProvider });
    return { ok: true, user: user };
  }

  // Sign in with Google (simulated for frontend demo)
  async loginWithGoogle(): Promise<LoginResult> {
    try {
      const simulatedGoogleUser = new User({
        email: 'athlete.user@gmail.com',
        name: 'Google Athlete',
        authProvider: 'google',
        pdpaAccepted: true,
        pdpaAcceptedAt: new Date().toISOString(),
        fitnessGoal: 'build_muscle',
        activityLevel: 'very_active',
        height: 178,
        weight: 74,
      });

      console.log('Google Sign-In successful', {
        email: simulatedGoogleUser.email,
        provider: simulatedGoogleUser.authProvider,
      });

      return { ok: true, user: simulatedGoogleUser };
    } catch (err: unknown) {
      let message = 'Google Sign-In failed.';
      if (err instanceof Error) {
        message = err.message;
      }
      return {
        ok: false,
        errors: { general: message },
      };
    }
  }
}

