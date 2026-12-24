import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../firebaseConfig';

/** What the auth context holds. */
interface AuthValue {
  /** The signed-in user, or null when signed out. */
  currentUser: User | null;
  /** True until Firebase has said whether someone is signed in. */
  loading: boolean;
}

const AuthContext = createContext<AuthValue>({ currentUser: null, loading: true });

/**
 * useAuth
 *
 * Reads the signed-in user from AuthProvider.
 *
 * @returns {AuthValue} The current user and whether auth is still loading.
 */
export const useAuth = (): AuthValue => {
  return useContext(AuthContext);
};

/**
 * AuthProvider
 *
 * Listens to Firebase Auth and shares the signed-in user. Renders its children only
 * once Firebase has said whether someone is signed in, so pages never flash the
 * login screen.
 *
 * @param {{ children: ReactNode }} props
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Runs on mount and whenever the user signs in or out.
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const value: AuthValue = { currentUser, loading };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
