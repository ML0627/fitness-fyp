// Use case: Log In
// One use case, one controller (BCE Pattern).
// Boundary: LoginScreen
// Entity: User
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
  login(email: string, password: string): LoginResult {
    const errors: LoginErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    const userName = trimmedEmail.split('@')[0];
    const user = new User({
      email: trimmedEmail,
      name: userName.charAt(0).toUpperCase() + userName.slice(1),
      authProvider: 'email',
      pdpaAccepted: true,
      fitnessGoal: 'stay_fit',
      activityLevel: 'moderately_active',
      height: 175,
      weight: 70,
    });

    console.log('Login successful', { email: user.email, provider: user.authProvider });
    return { ok: true, user };
  }

  // Use case: Sign in using Google / Gmail
  async loginWithGoogle(): Promise<LoginResult> {
    try {
      // Simulates the standard Google OAuth token exchange
      // In production, wire to Supabase auth with: supabase.auth.signInWithOAuth({ provider: 'google' })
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
      const message = err instanceof Error ? err.message : 'Google Sign-In failed.';
      return {
        ok: false,
        errors: { general: message },
      };
    }
  }
}

