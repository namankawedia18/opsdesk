import { Link } from 'react-router-dom';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { AuthDivider } from '../../components/ui/AuthDivider.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InputField } from '../../components/ui/InputField.jsx';
import { PasswordField } from '../../components/ui/PasswordField.jsx';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { validateRegisterForm } from '../../utils/validation.js';

export function RegisterPage() {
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
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    validate: validateRegisterForm,
  });

  function handleSubmit(event) {
    event.preventDefault();
    if (!validateOnSubmit()) {
      setStatusMessage('');
      return;
    }

    setStatusMessage(
      'Account provisioning is not connected yet. Registration details passed validation and await identity integration.',
    );
  }

  function handleGoogleContinue() {
    setStatusMessage(
      'Google SSO is not connected yet. Identity provider integration will be enabled in a subsequent step.',
    );
  }

  return (
    <AuthLayout
      title="Create your OpsDesk account"
      subtitle="Set up access to manage and triage IT incidents with your team."
      footer={
        <span>
          Already have an account? <Link to="/login">Sign in</Link>
        </span>
      }
    >
      <AlertBanner variant="info">{statusMessage}</AlertBanner>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <InputField
          id="register-full-name"
          name="fullName"
          label="Full name"
          type="text"
          value={values.fullName}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Alex Morgan"
          autoComplete="name"
          error={errors.fullName}
          required
        />

        <InputField
          id="register-email"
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

        <PasswordField
          id="register-password"
          name="password"
          label="Password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          autoComplete="new-password"
          hint="Use at least 8 characters with both letters and numbers."
          error={errors.password}
          required
        />

        <PasswordField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={values.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          autoComplete="new-password"
          error={errors.confirmPassword}
          required
        />

        <Button type="submit" variant="primary" fullWidth>
          Create account
        </Button>
      </form>

      <AuthDivider />

      <GoogleAuthButton onClick={handleGoogleContinue} />
    </AuthLayout>
  );
}
