import { Link } from 'react-router-dom';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { AuthDivider } from '../../components/ui/AuthDivider.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { CheckboxField } from '../../components/ui/CheckboxField.jsx';
import { InputField } from '../../components/ui/InputField.jsx';
import { PasswordField } from '../../components/ui/PasswordField.jsx';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { validateLoginForm } from '../../utils/validation.js';

export function LoginPage() {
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
      password: '',
      rememberMe: false,
    },
    validate: validateLoginForm,
  });

  function handleSubmit(event) {
    event.preventDefault();
    if (!validateOnSubmit()) {
      setStatusMessage('');
      return;
    }

    setStatusMessage(
      'Authentication provider is not connected yet. Sign-in validation passed and is ready for identity integration.',
    );
  }

  function handleGoogleContinue() {
    setStatusMessage(
      'Google SSO is not connected yet. Identity provider integration will be enabled in a subsequent step.',
    );
  }

  return (
    <AuthLayout
      title="Sign in to OpsDesk"
      subtitle="Enter your work credentials to access your incident workspace."
      footer={
        <span>
          Don&apos;t have an account?{' '}
          <Link to="/register">Create account</Link>
        </span>
      }
    >
      <AlertBanner variant="info">{statusMessage}</AlertBanner>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <InputField
          id="login-email"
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
          id="login-password"
          name="password"
          label="Password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          autoComplete="current-password"
          error={errors.password}
          labelAction={
            <Link to="/forgot-password" className="auth-label-action">
              Forgot password?
            </Link>
          }
          required
        />

        <CheckboxField
          id="login-remember"
          name="rememberMe"
          label="Remember me on this device"
          checked={values.rememberMe}
          onChange={handleChange}
        />

        <Button type="submit" variant="primary" fullWidth>
          Sign in
        </Button>
      </form>

      <AuthDivider />

      <GoogleAuthButton onClick={handleGoogleContinue} />
    </AuthLayout>
  );
}
