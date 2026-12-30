import { useEffect, useState } from 'react';
import { useAuth } from './useAuth.js';

export function useBackendUserSync() {
  const { user, backendUser, syncUserProfile } = useAuth();
  const [profileError, setProfileError] = useState('');
  const [profileRetryTick, setProfileRetryTick] = useState(0);

  useEffect(() => {
    if (!user || backendUser) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function loadProfile() {
      try {
        await syncUserProfile({ signal: controller.signal });
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setProfileError(
            error?.message || 'Unable to load your OpsDesk user profile.',
          );
        }
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [user, backendUser, syncUserProfile, profileRetryTick]);

  const profileLoading = Boolean(user && !backendUser && !profileError);

  function retryProfileSync() {
    setProfileError('');
    setProfileRetryTick((prev) => prev + 1);
  }

  return {
    profileLoading,
    profileError,
    retryProfileSync,
  };
}
