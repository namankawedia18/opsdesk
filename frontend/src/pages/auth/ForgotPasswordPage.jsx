import { Link } from 'react-router-dom';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ArrowLeftIcon } from '../../components/ui/Icons.jsx';
import { InputField } from '../../components/ui/InputField.jsx';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { validateForgotPasswordForm } from '../../utils/validation.js';

export function ForgotPasswordPage() {
  const {
    values,
    errors,
    statusMessage,
    setStatusMessage,
    handleChange,
    handleBlur,
    validateOnSubmit,
  } = useAuthForm({
    initialValues: {
      email: '',
    },
    validate: validateForgotPasswordForm,
  });

  function handleSubmit(event) {
    event.preventDefault();
    if (!validateOnSubmit()) {
      setStatusMessage('');
      return;
    }

    setStatusMessage(
      'Password reset service is not connected yet. Email validation passed and is ready for identity integration.',
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email address associated with your OpsDesk account to request a reset link."
      footer={
        <Link to="/login" className="auth-back-link">
          <ArrowLeftIcon size={15} />
          <span>Back to sign in</span>
        </Link>
      }
    >
      <AlertBanner variant="info">{statusMessage}</AlertBanner>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <InputField
          id="forgot-email"
          name="email"
          label="Work email"
          type="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="alex.morgan@company.com"
          autoComplete="email"
          error={errors.email}
          required
        />

        <Button type="submit" variant="primary" fullWidth>
          Reset password
        </Button>
      </form>
    </AuthLayout>
  );
}
