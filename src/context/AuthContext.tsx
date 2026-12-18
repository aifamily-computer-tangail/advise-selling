import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAPPED_ADMIN_EMAIL,
} from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  isAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  switchAccount: () => Promise<User | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const hostname =
    typeof window !== 'undefined' ? window.location.hostname : 'এই ডোমেইন';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `এই ডোমেইন (${hostname}) Firebase Authentication-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ "${hostname}" যোগ করুন।`;
    case 'auth/popup-blocked':
      return 'ব্রাউজার সাইন-ইন পপআপ ব্লক করেছে। অনুগ্রহ করে এই সাইটের পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'গুগল সাইন-ইন উইন্ডো সম্পন্ন হওয়ার আগেই বন্ধ হয়েছে। আবার চেষ্টা করুন।';
    case 'auth/operation-not-allowed':
      return 'Firebase Authentication-এ Google Sign-In চালু নেই। Firebase Console থেকে Google provider চালু করুন।';
    case 'auth/network-request-failed':
      return 'নেটওয়ার্ক সমস্যার কারণে গুগল সাইন-ইন সম্পন্ন করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।';
    case 'auth/internal-error':
      return 'গুগল সাইন-ইন সার্ভারে সাময়িক সমস্যা হয়েছে বা ডোমেইন/কুকি ব্লক করা আছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    default:
      if (err instanceof Error && err.message) {
        return `সাইন-ইন সম্পন্ন করা যায়নি (${err.message})।`;
      }
      return 'সাইন-ইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const signInInFlightRef = useRef(false);

  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      setAuthError(formatAuthError(err));
    });

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      setAuthError(null);
      const normalizedEmail = (nextUser.email || '').trim().toLowerCase();
      if (
        normalizedEmail === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        nextUser.emailVerified
      ) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists() && nextUser.emailVerified);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const clearAuthError = () => {
    setAuthError(null);
  };

  const signInWithGoogle = async (): Promise<User | null> => {
    if (signInInFlightRef.current) return null;
    signInInFlightRef.current = true;
    setSigningIn(true);
    setAuthError(null);

    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      // If browser blocks popups on standalone domains, try redirect fallback
      if (
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment') &&
        typeof window !== 'undefined' &&
        window.self === window.top
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectErr) {
          setAuthError(formatAuthError(redirectErr));
          return null;
        }
      }

      setAuthError(formatAuthError(err));
      return null;
    } finally {
      signInInFlightRef.current = false;
      setSigningIn(false);
    }
  };

  const switchAccount = async (): Promise<User | null> => {
    setAuthError(null);
    await firebaseSignOut(auth);
    return signInWithGoogle();
  };

  const signOut = async (): Promise<void> => {
    setAuthError(null);
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        isAdmin,
        authError,
        clearAuthError,
        signInWithGoogle,
        switchAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
