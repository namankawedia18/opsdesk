import { useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { createIncident } from '../../services/incidentService.js';
import { INCIDENT_PRIORITY_OPTIONS } from '../../utils/incidentFormatters.js';
import { validateCreateIncidentForm } from '../../utils/validation.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';
import { AlertCircleIcon, CloseIcon } from '../ui/Icons.jsx';
import { InputField } from '../ui/InputField.jsx';

export function ReportIncidentModal({ isOpen, onClose, onCreated }) {
  const { user } = useAuth();

  const {
    values,
    errors,
    banner,
    setBanner,
    clearBanner,
    isSubmitting,
    setIsSubmitting,
    handleChange,
    handleBlur,
    validateOnSubmit,
    resetForm,
  } = useAuthForm({
    initialValues: {
      title: '',
      description: '',
      priority: 'MEDIUM',
    },
    validate: validateCreateIncidentForm,
  });

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleClose() {
    if (isSubmitting) {
      return;
    }
    clearBanner();
    resetForm();
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!user) {
      setBanner({
        variant: 'error',
        message: 'You must be signed in to report an incident.',
      });
      return;
    }

    if (!validateOnSubmit()) {
      clearBanner();
      return;
    }

    setIsSubmitting(true);
    clearBanner();

    try {
      const created = await createIncident({
        title: values.title.trim(),
        description: values.description.trim(),
        priority: values.priority,
      });

      resetForm();
      onCreated(created);
    } catch (error) {
      setBanner({
        variant: 'error',
        message:
          error?.message || 'Unable to submit incident. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="dash-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className="dash-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-incident-title"
      >
        <div className="dash-modal-header">
          <div>
            <h2 id="report-incident-title" className="dash-modal-title">
              Report Incident
            </h2>
            <p className="dash-modal-subtitle">
              Submit a new IT issue for triage and resolution.
            </p>
          </div>

          <button
            type="button"
            className="dash-modal-close"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close report incident dialog"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="dash-modal-body">
          <AlertBanner variant={banner.variant}>{banner.message}</AlertBanner>

          <form className="dash-modal-form" onSubmit={handleSubmit} noValidate>
            <InputField
              id="incident-title"
              name="title"
              label="Title"
              type="text"
              value={values.title}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g., VPN connection drops after authentication"
              error={errors.title}
              disabled={isSubmitting}
              required
            />

            <div className="auth-field">
              <div className="auth-label-row">
                <label className="auth-label" htmlFor="incident-description">
                  Description
                </label>
              </div>
              <textarea
                id="incident-description"
                name="description"
                value={values.description}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Describe what happened, affected systems, and steps to reproduce..."
                disabled={isSubmitting}
                required
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? 'incident-description-error' : undefined
                }
                className={[
                  'dash-textarea',
                  errors.description ? 'is-invalid' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              />
              {errors.description ? (
                <p
                  id="incident-description-error"
                  className="auth-field-error"
                  role="alert"
                >
                  <AlertCircleIcon size={14} />
                  <span>{errors.description}</span>
                </p>
              ) : null}
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label className="auth-label" htmlFor="incident-priority">
                  Priority
                </label>
              </div>
              <select
                id="incident-priority"
                name="priority"
                className="auth-input"
                value={values.priority}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.priority)}
              >
                {INCIDENT_PRIORITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.priority ? (
                <p className="auth-field-error" role="alert">
                  <AlertCircleIcon size={14} />
                  <span>{errors.priority}</span>
                </p>
              ) : null}
            </div>

            <div className="dash-modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Incident'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
