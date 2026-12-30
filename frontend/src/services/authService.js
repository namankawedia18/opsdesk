import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from './firebase.js';

const COMMON_ERROR_MESSAGES = {
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests':
    'Too many attempts. Please wait a few minutes before trying again.',
  'auth/network-request-failed':
    'Network error. Check your internet connection and try again.',
  'auth/operation-not-allowed':
    'Email/password authentication is not enabled for this Firebase project.',
  'auth/user-disabled':
    'This account has been disabled. Contact your OpsDesk administrator.',
  'auth/internal-error':
    'An unexpected authentication error occurred. Please try again.',
};

const CONTEXT_ERROR_MESSAGES = {
  login: {
    'auth/invalid-credential':
      'Invalid email or password. Please check your credentials and try again.',
    'auth/user-not-found':
      'Invalid email or password. Please check your credentials and try again.',
    'auth/wrong-password':
      'Invalid email or password. Please check your credentials and try again.',
  },
  register: {
    'auth/email-already-in-use':
      'An account with this email address already exists. Sign in or reset your password.',
    'auth/weak-password':
      'Password is too weak. Use at least 8 characters with letters and numbers.',
  },
  reset: {
    'auth/user-not-found': 'No account was found with that email address.',
    'auth/missing-email': 'Email address is required.',
  },
};

export function getFirebaseAuthErrorMessage(error, context = 'login') {
  const code = error?.code;
  if (!code) {
    return 'Unable to complete the request. Please try again.';
  }

  const contextMessage = CONTEXT_ERROR_MESSAGES[context]?.[code];
  if (contextMessage) {
    return contextMessage;
  }

  if (COMMON_ERROR_MESSAGES[code]) {
    return COMMON_ERROR_MESSAGES[code];
  }

  return 'Authentication request failed. Please verify your details and try again.';
}

export async function registerWithEmail({ fullName, email, password }) {
  const normalizedEmail = email.trim();
  const normalizedName = fullName.trim();

  const credential = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    password,
  );

  if (normalizedName) {
    await updateProfile(credential.user, { displayName: normalizedName });
  }

  return credential.user;
}

export async function loginWithEmail({ email, password, rememberMe }) {
  const persistence = rememberMe
    ? browserLocalPersistence
    : browserSessionPersistence;

  await setPersistence(auth, persistence);

  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );

  return credential.user;
}

export async function requestPasswordReset(email) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser() {
  await signOut(auth);
}
