import { useEffect } from 'react';
import { Button } from '../ui/Button.jsx';
import { CloseIcon } from '../ui/Icons.jsx';

export function DeactivateUserModal({
  targetUser,
  isSubmitting,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!targetUser) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [targetUser, isSubmitting, onCancel]);

  if (!targetUser) {
    return null;
  }

  return (
    <div
      className="dash-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onCancel();
        }
      }}
    >
      <div
        className="dash-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="deactivate-user-title"
      >
        <div className="dash-modal-header">
          <div>
            <h2 id="deactivate-user-title" className="dash-modal-title">
              Deactivate user account
            </h2>
            <p className="dash-modal-subtitle">
              Confirm account deactivation for {targetUser.full_name}.
            </p>
          </div>

          <button
            type="button"
            className="dash-modal-close"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close deactivation confirmation dialog"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="dash-modal-body">
          <p className="dash-state-text">
            Are you sure you want to deactivate{' '}
            <strong>{targetUser.full_name}</strong> ({targetUser.email})? They
            will be blocked from accessing OpsDesk until an administrator
            reactivates the account.
          </p>

          <div className="dash-modal-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <button
              type="button"
              className="dash-btn-danger-solid"
              disabled={isSubmitting}
              onClick={() => onConfirm(targetUser)}
            >
              {isSubmitting ? 'Deactivating...' : 'Deactivate Account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
