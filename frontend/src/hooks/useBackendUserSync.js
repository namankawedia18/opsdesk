import { useEffect } from 'react';
import { useAuth } from './useAuth.js';

export function useBackendUserSync() {
  const {
    user,
    backendUser,
    profileLoading,
    profileError,
    retryProfileSync,
    syncUserProfile,
  } = useAuth();

  useEffect(() => {
    if (user && !backendUser && !profileError) {
      syncUserProfile().catch(() => {
        // Handled via AuthContext profileError state.
      });
    }
  }, [user, backendUser, profileError, syncUserProfile]);

  return {
    profileLoading,
    profileError,
    retryProfileSync,
  };
}
