import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase/firebaseClient';

export async function signInUser(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function signUpUser(displayName, email, password) {
  const normalizedEmail = email.trim();
  const anonymousUser = auth.currentUser?.isAnonymous ? auth.currentUser : null;
  const credential = anonymousUser
    ? await linkWithCredential(anonymousUser, EmailAuthProvider.credential(normalizedEmail, password))
    : await createUserWithEmailAndPassword(auth, normalizedEmail, password);

  await updateProfile(credential.user, { displayName: displayName.trim() });
  return credential.user;
}

export async function signOutUser() {
  if (auth) await signOut(auth);
}

export function authErrorMessage(error) {
  const messages = {
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/email-already-in-use': 'An account already exists for this email. Sign in instead.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/user-not-found': 'No account was found for this email.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/network-request-failed': 'Network unavailable. Check your connection and try again.',
    'auth/operation-not-allowed': 'Enable Email/Password sign-in in your Firebase Console.',
    'auth/credential-already-in-use': 'This email already has an account. Sign in to it instead.',
  };
  return messages[error?.code] || 'Could not complete that request. Check your details and try again.';
}
