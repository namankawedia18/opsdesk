import { useState } from 'react';
import { getFirebaseAuthErrorMessage } from '../services/authService.js';
import { useAuth } from './useAuth.js';

export function useGoogleSignIn({ clearBanner, setBanner, onSuccess }) {
  const { signInWithGoogle } = useAuth();
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  async function handleGoogleSignIn() {
    setIsGoogleSubmitting(true);
    clearBanner();

    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (error) {
      setBanner({
        variant: 'error',
        message: getFirebaseAuthErrorMessage(error, 'google'),
      });
    } finally {
      setIsGoogleSubmitting(false);
    }
  }

  return { isGoogleSubmitting, handleGoogleSignIn };
}
