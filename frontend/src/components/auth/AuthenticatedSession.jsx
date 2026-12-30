import { useState } from 'react';
import { getFirebaseAuthErrorMessage } from '../../services/authService.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';
import { LogOutIcon } from '../ui/Icons.jsx';

export function AuthenticatedSession({
  user,
  successMessage = 'You are currently signed in to OpsDesk.',
  onSignOut,
}) {
  const [signingOut, setSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSignOutClick() {
    setSigningOut(true);
    setErrorMessage('');
    try {
      await onSignOut();
    } catch (error) {
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div>
      <AlertBanner variant={errorMessage ? 'error' : 'success'}>
        {errorMessage || successMessage}
      </AlertBanner>

      <div className="auth-session-details">
        <div className="auth-session-row">
          <span className="auth-session-label">Full name</span>
          <span className="auth-session-value">
            {user.displayName || 'Not provided'}
          </span>
        </div>

        <div className="auth-session-row">
          <span className="auth-session-label">Work email</span>
          <span className="auth-session-value">{user.email}</span>
        </div>
      </div>

      <Button
        type="button"
        variant="secondary"
        fullWidth
        disabled={signingOut}
        onClick={handleSignOutClick}
      >
        <LogOutIcon size={16} />
        <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
      </Button>
    </div>
  );
}
