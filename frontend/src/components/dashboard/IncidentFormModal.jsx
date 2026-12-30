import { useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { INCIDENT_PRIORITY_OPTIONS } from '../../utils/incidentFormatters.js';
import { validateCreateIncidentForm } from '../../utils/validation.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';
import { AlertCircleIcon, CloseIcon } from '../ui/Icons.jsx';
import { InputField } from '../ui/InputField.jsx';

const MODE_COPY = {
  create: {
    heading: 'Report Incident',
    subtitle: 'Submit a new IT issue for triage and resolution.',
    submitLabel: 'Submit Incident',
    submittingLabel: 'Submitting...',
    closeLabel: 'Close report incident dialog',
    authRequiredMessage: 'You must be signed in to report an incident.',
    fallbackErrorMessage: 'Unable to submit incident. Please try again.',
  },
  edit: {
    heading: 'Edit Incident',
    subtitle: 'Update the incident title, description, or priority level.',
    submitLabel: 'Save Changes',
    submittingLabel: 'Saving...',
    closeLabel: 'Close edit incident dialog',
    authRequiredMessage: 'You must be signed in to edit an incident.',
    fallbackErrorMessage: 'Unable to update incident. Please try again.',
  },
};

export function IncidentFormModal({
  mode = 'create',
  initialIncident = null,
  onClose,
  onSubmitIncident,
  onSuccess,
}) {
  const { user } = useAuth();
  const copy = MODE_COPY[mode] ?? MODE_COPY.create;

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
      title: initialIncident?.title ?? '',
      description: initialIncident?.description ?? '',
      priority: initialIncident?.priority ?? 'MEDIUM',
    },
    validate: validateCreateIncidentForm,
  });

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  function handleClose() {
    if (isSubmitting) {
      return;
    }
    clearBanner();
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!user) {
      setBanner({
        variant: 'error',
        message: copy.authRequiredMessage,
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
      const result = await onSubmitIncident({
        title: values.title.trim(),
        description: values.description.trim(),
        priority: values.priority,
      });

      resetForm();
      onSuccess(result);
    } catch (error) {
      setBanner({
        variant: 'error',
        message: error?.message || copy.fallbackErrorMessage,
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
        aria-labelledby="incident-form-modal-title"
      >
        <div className="dash-modal-header">
          <div>
            <h2 id="incident-form-modal-title" className="dash-modal-title">
              {copy.heading}
            </h2>
            <p className="dash-modal-subtitle">{copy.subtitle}</p>
          </div>

          <button
            type="button"
            className="dash-modal-close"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label={copy.closeLabel}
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
              maxLength={255}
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
                {isSubmitting ? copy.submittingLabel : copy.submitLabel}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
