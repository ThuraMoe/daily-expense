import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { getAppAuth } from '../firebaseConfig';
import { DEMO_UID, IS_DEMO } from '@/demo/mode';

/** What the auth context holds. */
interface AuthValue {
  /** The signed-in user (in the demo, the made-up demo account), or null when signed out. */
  currentUser: User | null;
  /** True until Firebase has said whether someone is signed in. */
  loading: boolean;
  /** True in demo mode (no sign-in; sample data in this tab only). */
  isDemo: boolean;
}

const AuthContext = createContext<AuthValue>({ currentUser: null, loading: true, isDemo: false });

/**
 * The made-up account the demo shows. It only has the fields the app reads; it is
 * never sent to Firebase (Firebase is not used at all in the demo).
 */
const DEMO_USER = { uid: DEMO_UID, displayName: 'Demo', email: null, photoURL: null } as unknown as User;

/**
 * useAuth
 *
 * Reads the signed-in user from AuthProvider.
 *
 * @returns {AuthValue} The current user, whether auth is still loading, and demo mode.
 */
export const useAuth = (): AuthValue => {
  return useContext(AuthContext);
};

/**
 * AuthProvider
 *
 * Listens to Firebase Auth and shares the signed-in user. Renders its children only
 * once Firebase has said whether someone is signed in, so pages never flash the
 * login screen. In demo mode Firebase Auth is not started at all: the made-up demo
 * account is shared at once.
 *
 * @param {{ children: ReactNode }} props
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(IS_DEMO ? DEMO_USER : null);
  const [loading, setLoading] = useState(!IS_DEMO);

  useEffect(() => {
    if (IS_DEMO) return;
    // Runs on mount and whenever the user signs in or out.
    const unsubscribe = onAuthStateChanged(getAppAuth(), (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const value: AuthValue = { currentUser, loading, isDemo: IS_DEMO };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
