import { AuthRepository, SellerWorkspaceRepository, auth, db, fromFirestoreUserDoc, toFirestoreUserDoc } from '@aosell/core';
import type { AppUser, FirestoreUserDoc, SellerProfile } from '@aosell/core';
import { GoogleAuthProvider, OAuthProvider, signInWithCredential, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

// Defined here (not in the lib/auth/*-sign-in.ts native helpers) so those
// files — which import native-only SDKs — are only reached via dynamic import.
export class AppleSignInCanceledError extends Error {}
export class GoogleSignInCanceledError extends Error {}

const POPUP_CANCEL_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

type SellerAuthValue = {
  isLoading: boolean;
  currentUser: AppUser | null;
  /** The signed-in account's seller profile; null when this account does not sell (yet). */
  sellerProfile: SellerProfile | null;
  sellerLoaded: boolean;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SellerAuthContext = createContext<SellerAuthValue | null>(null);

function fallbackEmail(uid: string) {
  return `${uid}@anonymous.aosell.app`;
}

// One AoSell account for buying and selling: a first sign-in here creates the
// same users/{uid} document the customer app would, with no seller role.
async function ensureUserDocument(uid: string, email: string) {
  const ref = doc(db, 'users', uid);
  const snapshot = await getDoc(ref);
  const existing = snapshot.exists() ? fromFirestoreUserDoc(uid, snapshot.data() as FirestoreUserDoc) : null;
  const user: AppUser = {
    id: uid,
    email,
    role: existing?.role ?? 'buyer',
    isActive: true,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, toFirestoreUserDoc(user), { merge: true });
  return user;
}

function errorCode(error: unknown) {
  return error && typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
}

export function SellerAuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [sellerLoaded, setSellerLoaded] = useState(false);

  useEffect(() => AuthRepository.subscribe(setCurrentUser, () => setIsLoading(false)), []);

  useEffect(() => {
    setSellerProfile(null);
    setSellerLoaded(false);
    if (!currentUser) return;
    return SellerWorkspaceRepository.subscribeOwnedSeller(currentUser.id, (seller) => {
      setSellerProfile(seller);
      setSellerLoaded(true);
    });
  }, [currentUser?.id]);

  async function signIn(input: { email: string; password: string }) {
    await AuthRepository.signIn(input);
  }

  async function signInWithGoogle() {
    if (Platform.OS === 'web') {
      try {
        const credential = await signInWithPopup(auth, new GoogleAuthProvider());
        setCurrentUser(await ensureUserDocument(credential.user.uid, credential.user.email ?? fallbackEmail(credential.user.uid)));
      } catch (error) {
        if (POPUP_CANCEL_CODES.has(errorCode(error))) throw new GoogleSignInCanceledError();
        throw error;
      }
      return;
    }
    const { performGoogleSignIn } = await import('@/lib/auth/google-sign-in');
    const { idToken } = await performGoogleSignIn();
    const userCredential = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    setCurrentUser(await ensureUserDocument(userCredential.user.uid, userCredential.user.email ?? fallbackEmail(userCredential.user.uid)));
  }

  async function signInWithApple() {
    if (Platform.OS === 'web') {
      try {
        const provider = new OAuthProvider('apple.com');
        provider.addScope('email');
        const credential = await signInWithPopup(auth, provider);
        setCurrentUser(await ensureUserDocument(credential.user.uid, credential.user.email ?? fallbackEmail(credential.user.uid)));
      } catch (error) {
        if (POPUP_CANCEL_CODES.has(errorCode(error))) throw new AppleSignInCanceledError();
        throw error;
      }
      return;
    }
    const { performAppleSignIn } = await import('@/lib/auth/apple-sign-in');
    const { idToken, rawNonce } = await performAppleSignIn();
    const credential = new OAuthProvider('apple.com').credential({ idToken, rawNonce });
    const userCredential = await signInWithCredential(auth, credential);
    setCurrentUser(await ensureUserDocument(userCredential.user.uid, userCredential.user.email ?? fallbackEmail(userCredential.user.uid)));
  }

  return (
    <SellerAuthContext.Provider
      value={{
        isLoading,
        currentUser,
        sellerProfile,
        sellerLoaded,
        signIn,
        signInWithGoogle,
        signInWithApple,
        resetPassword: (email) => AuthRepository.resetPassword(email),
        signOut: () => AuthRepository.signOut(),
      }}>
      {children}
    </SellerAuthContext.Provider>
  );
}

export function useSellerAuth() {
  const value = useContext(SellerAuthContext);
  if (!value) throw new Error('useSellerAuth must be used within SellerAuthProvider');
  return value;
}
