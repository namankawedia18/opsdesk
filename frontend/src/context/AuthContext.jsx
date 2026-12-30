import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  requestPasswordReset,
} from '../services/authService.js';
import { auth } from '../services/firebase.js';
import { AuthContext } from './authContextValue.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Forces a consumer re-render when updateProfile mutates auth.currentUser in place.
  const [profileRevision, setProfileRevision] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const register = useCallback(async ({ fullName, email, password }) => {
    const createdUser = await registerWithEmail({ fullName, email, password });
    setUser(auth.currentUser ?? createdUser);
    setProfileRevision((prev) => prev + 1);
    return auth.currentUser ?? createdUser;
  }, []);

  const signIn = useCallback(async ({ email, password, rememberMe }) => {
    const signedInUser = await loginWithEmail({ email, password, rememberMe });
    setUser(auth.currentUser ?? signedInUser);
    return auth.currentUser ?? signedInUser;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const signedInUser = await loginWithGoogle();
    setUser(auth.currentUser ?? signedInUser);
    setProfileRevision((prev) => prev + 1);
    return auth.currentUser ?? signedInUser;
  }, []);

  const resetPassword = useCallback(async (email) => {
    await requestPasswordReset(email);
  }, []);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      profileRevision,
      register,
      signIn,
      signInWithGoogle,
      resetPassword,
      signOut,
    }),
    [
      user,
      loading,
      profileRevision,
      register,
      signIn,
      signInWithGoogle,
      resetPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
