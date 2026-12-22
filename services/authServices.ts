// All Firebase Auth + Firestore calls for sign up, log in, log out and account updates.
// Controllers call this file, so screens never talk to Firebase directly.
import {
  EmailAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Account } from '../frontend/entity/Account';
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
    case 'auth/requires-recent-login':
      return 'Please log in again to do this.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

// ---------- Create account ----------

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

// ---------- Log in / out ----------

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export const logout = () => signOut(auth);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());

export type SessionResult =
  | { ok: true; user: Account; isAdmin: boolean }
  | { ok: false; reason: 'no_profile' | 'suspended' };

// Load the signed-in user's profile document from Firestore (users/{uid})
export async function loadSession(fbUser: FirebaseUser): Promise<SessionResult> {
  const snap = await getDoc(doc(db, 'users', fbUser.uid));
  if (!snap.exists()) return { ok: false, reason: 'no_profile' };
  const d = snap.data();
  if (d.isSuspended) return { ok: false, reason: 'suspended' };

  // After a verified email change, Auth has the new email but the profile doc is stale
  if (fbUser.email && d.email !== fbUser.email) {
    updateDoc(doc(db, 'users', fbUser.uid), { email: fbUser.email }).catch(() => {});
  }

  const user = new Account({
    accountId: fbUser.uid,
    email: fbUser.email ?? d.email,
    username: d.name ?? fbUser.displayName ?? undefined,
    role: d.role === 'admin' ? 'admin' : 'member',
    isLoggedIn: true,
    isSuspended: Boolean(d.isSuspended),
    isProfilePrivate: Boolean(d.isProfilePrivate),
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
  return { ok: true, user, isAdmin: user.isSystemAdmin };
}

// ---------- Update account (signed-in user edits their own details) ----------

export type MyAccountUpdate = {
  name: string;
  email: string;
  height?: number;
  weight?: number;
  currentPassword?: string;
  newPassword?: string;
};

export async function updateMyAccount(update: MyAccountUpdate): Promise<{ emailVerificationSent: boolean }> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.email) {
    throw Object.assign(new Error('Not signed in'), { code: 'app/not-signed-in' });
  }

  const newEmail = update.email.trim();
  const emailChanged = newEmail.toLowerCase() !== fbUser.email.toLowerCase();
  const passwordChanged = Boolean(update.newPassword);

  // Changing the email or password is sensitive, so confirm the current password first.
  // These run before any Firestore write, so a wrong password changes nothing.
  if (emailChanged || passwordChanged) {
    if (!update.currentPassword) {
      throw Object.assign(new Error('Current password required'), {
        code: 'app/current-password-required',
      });
    }
    await reauthenticateWithCredential(
      fbUser,
      EmailAuthProvider.credential(fbUser.email, update.currentPassword),
    );
  }

  if (passwordChanged) {
    await updatePassword(fbUser, update.newPassword as string);
  }

  // The email only switches after the user clicks the link sent to the new address
  let emailVerificationSent = false;
  if (emailChanged) {
    await verifyBeforeUpdateEmail(fbUser, newEmail);
    emailVerificationSent = true;
  }

  if (update.name !== fbUser.displayName) {
    await updateProfile(fbUser, { displayName: update.name });
  }

  // Profile document: only fields a member may change (the Firestore rules block role / isSuspended)
  const changes: Record<string, unknown> = { name: update.name, updatedAt: serverTimestamp() };
  if (update.height !== undefined) changes.height = update.height;
  if (update.weight !== undefined) changes.weight = update.weight;
  await updateDoc(doc(db, 'users', fbUser.uid), changes);

  return { emailVerificationSent };
}

export type FitnessProfileUpdate = {
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  age: number;
  height: number;
  weight: number;
  fitnessGoal: 'weight_loss' | 'build_muscle' | 'stay_fit' | 'improve_endurance' | 'increase_strength';
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
};

export async function saveFitnessProfile(profile: FitnessProfileUpdate): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw Object.assign(new Error('Not signed in'), { code: 'app/not-signed-in' });
  }
  await updateDoc(doc(db, 'users', fbUser.uid), {
    gender: profile.gender,
    age: profile.age,
    height: profile.height,
    weight: profile.weight,
    fitnessGoal: profile.fitnessGoal,
    activityLevel: profile.activityLevel,
    updatedAt: serverTimestamp(),
  });
}