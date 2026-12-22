// # Actor: Registered User / System Admin (US #20 Log In — checks Account.role)
// Controller for Use Case #20: Log In (Registered User)
// Called by: LoginScreen.tsx
// Entity used: Account.ts
import { authErrorMessage, loadSession, loginWithEmail, logout } from '../../services/authServices';
import { Account } from '../entity/Account';

export type LoginErrors = {
  email?: string;
  password?: string;
  general?: string;
};

export type LoginResult =
  | { ok: true; user: Account; isAdmin: boolean }
  | { ok: false; errors: LoginErrors };

export class LoginController {
  // Validate email + password, sign in with Firebase Auth, then load the
  // user's profile from Firestore and return it as a User object
  async login(email: string, password: string): Promise<LoginResult> {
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

    try {
      const fbUser = await loginWithEmail(trimmedEmail, password);
      const session = await loadSession(fbUser);

      if (!session.ok) {
        await logout();
        return {
          ok: false,
          errors: {
            general:
              session.reason === 'suspended'
                ? 'This account has been suspended.'
                : 'No profile found for this account.',
          },
        };
      }

      console.log('Login successful', {
        email: session.user.email,
        provider: session.user.authProvider,
      });
      return { ok: true, user: session.user, isAdmin: session.isAdmin };
    } catch (err: unknown) {
      return { ok: false, errors: { general: authErrorMessage(err) } };
    }
  }

  // Sign in with Google (still simulated for frontend demo)
  async loginWithGoogle(): Promise<LoginResult> {
    try {
      const simulatedGoogleUser = new Account({
        email: 'athlete.user@gmail.com',
        username: 'Google Athlete',
        isLoggedIn: true,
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

      return { ok: true, user: simulatedGoogleUser, isAdmin: false };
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