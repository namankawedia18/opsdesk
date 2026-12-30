import { onAuthStateChanged } from 'firebase/auth';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import { clearDashboardCache } from '../utils/dashboardCache.js';
import { AuthContext } from './authContextValue.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [backendUser, setBackendUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [sessionError, setSessionError] = useState('');
  // Forces a consumer re-render when updateProfile mutates auth.currentUser in place.
  const [profileRevision, setProfileRevision] = useState(0);

  const activeUidRef = useRef(null);
  const syncInFlightRef = useRef(null);
  const registrationInProgressRef = useRef(false);

  const syncUserProfile = useCallback(async (options) => {
    const currentUid = auth.currentUser?.uid ?? null;
    if (!currentUid) {
      return null;
    }

    if (syncInFlightRef.current) {
      return syncInFlightRef.current;
    }

    setProfileError('');

    const request = syncCurrentUserProfile(options)
      .then((profile) => {
        if (auth.currentUser?.uid === currentUid) {
          setBackendUser(profile);
          setProfileError('');
        }
        return profile;
      })
      .catch((error) => {
        if (
          auth.currentUser?.uid === currentUid &&
          error?.code !== 'REQUEST_ABORTED'
        ) {
          setProfileError(
            error?.message || 'Unable to load your OpsDesk user profile.',
          );
        }
        throw error;
      })
      .finally(() => {
        if (syncInFlightRef.current === request) {
          syncInFlightRef.current = null;
        }
      });

    syncInFlightRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const nextUid = firebaseUser?.uid ?? null;
      const previousUid = activeUidRef.current;

      if (previousUid !== nextUid) {
        clearDashboardCache();
        syncInFlightRef.current = null;
        setBackendUser(null);
        setProfileError('');
      }

      activeUidRef.current = nextUid;
      setUser(firebaseUser);
      setLoading(false);

      if (firebaseUser && !registrationInProgressRef.current) {
        syncUserProfile().catch(() => {
          // Handled via profileError state in AuthContext.
        });
      }
    });

    return unsubscribe;
  }, [syncUserProfile]);

  useEffect(() => {
    return setUnauthorizedHandler(async ({ message }) => {
      clearDashboardCache();
      syncInFlightRef.current = null;
      setSessionError(
        message || 'Your session has expired. Please sign in again.',
      );
      setBackendUser(null);
      setProfileError('');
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

  const retryProfileSync = useCallback(() => {
    setProfileError('');
    return syncUserProfile().catch(() => null);
  }, [syncUserProfile]);

  const getIdToken = useCallback(async (forceRefresh = false) => {
    if (!auth.currentUser) {
      return null;
    }
    return auth.currentUser.getIdToken(forceRefresh);
  }, []);

  const register = useCallback(
    async ({ fullName, email, password }) => {
      setSessionError('');
      clearDashboardCache();
      registrationInProgressRef.current = true;
      try {
        const createdUser = await registerWithEmail({
          fullName,
          email,
          password,
        });
        setUser(auth.currentUser ?? createdUser);
        setProfileRevision((prev) => prev + 1);
        return auth.currentUser ?? createdUser;
      } finally {
        registrationInProgressRef.current = false;
        if (auth.currentUser) {
          syncUserProfile().catch(() => {
            // Handled via profileError state in AuthContext.
          });
        }
      }
    },
    [syncUserProfile],
  );

  const signIn = useCallback(async ({ email, password, rememberMe }) => {
    setSessionError('');
    clearDashboardCache();
    const signedInUser = await loginWithEmail({ email, password, rememberMe });
    setUser(auth.currentUser ?? signedInUser);
    return auth.currentUser ?? signedInUser;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSessionError('');
    clearDashboardCache();
    const signedInUser = await loginWithGoogle();
    setUser(auth.currentUser ?? signedInUser);
    setProfileRevision((prev) => prev + 1);
    return auth.currentUser ?? signedInUser;
  }, []);

  const resetPassword = useCallback(async (email) => {
    await requestPasswordReset(email);
  }, []);

  const signOut = useCallback(async () => {
    clearDashboardCache();
    syncInFlightRef.current = null;
    setSessionError('');
    setProfileError('');
    setBackendUser(null);
    await logoutUser();
    setUser(null);
  }, []);

  const profileLoading = Boolean(user && !backendUser && !profileError);

  const value = useMemo(
    () => ({
      user,
      backendUser,
      loading,
      profileLoading,
      profileError,
      retryProfileSync,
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
      profileLoading,
      profileError,
      retryProfileSync,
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
