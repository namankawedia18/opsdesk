import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler } from '../services/apiClient.js';
import {
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  requestPasswordReset,
} from '../services/authService.js';
import { auth } from '../services/firebase.js';
import { syncCurrentUserProfile } from '../services/userService.js';
import { AuthContext } from './authContextValue.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [backendUser, setBackendUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  // Forces a consumer re-render when updateProfile mutates auth.currentUser in place.
  const [profileRevision, setProfileRevision] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setBackendUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    return setUnauthorizedHandler(async ({ message }) => {
      setSessionError(
        message || 'Your session has expired. Please sign in again.',
      );
      setBackendUser(null);
      try {
        await logoutUser();
      } catch {
        // Ensure local auth state clears even if Firebase signOut fails offline.
      }
      setUser(null);
    });
  }, []);

  const clearSessionError = useCallback(() => {
    setSessionError('');
  }, []);

  const getIdToken = useCallback(async (forceRefresh = false) => {
    if (!auth.currentUser) {
      return null;
    }
    return auth.currentUser.getIdToken(forceRefresh);
  }, []);

  const syncUserProfile = useCallback(async (options) => {
    const profile = await syncCurrentUserProfile(options);
    setBackendUser(profile);
    return profile;
  }, []);

  const register = useCallback(async ({ fullName, email, password }) => {
    setSessionError('');
    const createdUser = await registerWithEmail({ fullName, email, password });
    setUser(auth.currentUser ?? createdUser);
    setProfileRevision((prev) => prev + 1);
    return auth.currentUser ?? createdUser;
  }, []);

  const signIn = useCallback(async ({ email, password, rememberMe }) => {
    setSessionError('');
    const signedInUser = await loginWithEmail({ email, password, rememberMe });
    setUser(auth.currentUser ?? signedInUser);
    return auth.currentUser ?? signedInUser;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSessionError('');
    const signedInUser = await loginWithGoogle();
    setUser(auth.currentUser ?? signedInUser);
    setProfileRevision((prev) => prev + 1);
    return auth.currentUser ?? signedInUser;
  }, []);

  const resetPassword = useCallback(async (email) => {
    await requestPasswordReset(email);
  }, []);

  const signOut = useCallback(async () => {
    setSessionError('');
    setBackendUser(null);
    await logoutUser();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      backendUser,
      loading,
      isAuthenticated: Boolean(user),
      sessionError,
      clearSessionError,
      profileRevision,
      getIdToken,
      syncUserProfile,
      register,
      signIn,
      signInWithGoogle,
      resetPassword,
      signOut,
    }),
    [
      user,
      backendUser,
      loading,
      sessionError,
      clearSessionError,
      profileRevision,
      getIdToken,
      syncUserProfile,
      register,
      signIn,
      signInWithGoogle,
      resetPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
