import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { User } from '../frontend/entity/User';
import { auth, db } from './firebaseConfig';

export function authErrorMessage(err: unknown): string {
  switch ((err as { code?: string })?.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  profile: Record<string, unknown>,
) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    await updateProfile(cred.user, { displayName: String(profile.name ?? '') });
    await setDoc(doc(db, 'users', cred.user.uid), {
      ...profile,
      email: cred.user.email,
      role: 'member',
      isSuspended: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    await deleteUser(cred.user).catch(() => {}); // no auth user without a profile
    throw err;
  }
  sendEmailVerification(cred.user).catch(() => {});
  return cred.user;
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export const logout = () => signOut(auth);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());

export type SessionResult =
  | { ok: true; user: User; isAdmin: boolean }
  | { ok: false; reason: 'no_profile' | 'suspended' };

export async function loadSession(fbUser: FirebaseUser): Promise<SessionResult> {
  const snap = await getDoc(doc(db, 'users', fbUser.uid));
  if (!snap.exists()) return { ok: false, reason: 'no_profile' };
  const d = snap.data();
  if (d.isSuspended) return { ok: false, reason: 'suspended' };

  const user = new User({
    id: fbUser.uid,
    email: fbUser.email ?? d.email,
    name: d.name ?? fbUser.displayName ?? undefined,
    gender: d.gender,
    age: d.age,
    height: d.height,
    weight: d.weight,
    fitnessGoal: d.fitnessGoal,
    activityLevel: d.activityLevel,
    pdpaAccepted: Boolean(d.pdpaAcceptedAt),
    pdpaAcceptedAt: d.pdpaAcceptedAt,
    authProvider: 'email',
  });
  return { ok: true, user, isAdmin: d.role === 'admin' };
}