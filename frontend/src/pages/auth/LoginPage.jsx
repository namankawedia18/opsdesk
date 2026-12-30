import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthenticatedSession } from '../../components/auth/AuthenticatedSession.jsx';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { AuthDivider } from '../../components/ui/AuthDivider.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { CheckboxField } from '../../components/ui/CheckboxField.jsx';
import { InputField } from '../../components/ui/InputField.jsx';
import { PasswordField } from '../../components/ui/PasswordField.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { getFirebaseAuthErrorMessage } from '../../services/authService.js';
import { validateLoginForm } from '../../utils/validation.js';

export function LoginPage() {
  const { user, loading, sessionError, clearSessionError, signIn, signOut } =
    useAuth();
  const [sessionSuccessMessage, setSessionSuccessMessage] = useState('');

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
      email: '',
      password: '',
      rememberMe: false,
    },
    validate: validateLoginForm,
  });

  const { isGoogleSubmitting, handleGoogleSignIn } = useGoogleSignIn({
    clearBanner,
    setBanner,
    onSuccess: () => {
      setSessionSuccessMessage('Signed in with Google successfully.');
      resetForm();
    },
  });

  const isBusy = isSubmitting || isGoogleSubmitting;

  async function handleSubmit(event) {
    event.preventDefault();
    clearSessionError();
    if (!validateOnSubmit()) {
      clearBanner();
      return;
    }

    setIsSubmitting(true);
    clearBanner();

    try {
      await signIn({
        email: values.email,
        password: values.password,
        rememberMe: values.rememberMe,
      });
      setSessionSuccessMessage('Signed in successfully.');
      resetForm();
    } catch (error) {
      setBanner({
        variant: 'error',
        message: getFirebaseAuthErrorMessage(error, 'login'),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    setSessionSuccessMessage('');
    clearBanner();
  }

  if (loading) {
    return (
      <AuthLayout
        title="Sign in to OpsDesk"
        subtitle="Checking your authentication session..."
      >
        <p className="auth-loading-state">Loading session...</p>
      </AuthLayout>
    );
  }

  if (user) {
    return (
      <AuthLayout
        title="Active session"
        subtitle="Your OpsDesk account is authenticated."
      >
        <AuthenticatedSession
          user={user}
          successMessage={
            sessionSuccessMessage || 'You are currently signed in to OpsDesk.'
          }
          onSignOut={handleSignOut}
        />
      </AuthLayout>
    );
  }

  const activeBanner = banner.message
    ? banner
    : sessionError
      ? { variant: 'error', message: sessionError }
      : { variant: 'info', message: '' };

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
      <AlertBanner variant={activeBanner.variant}>
        {activeBanner.message}
      </AlertBanner>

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
          disabled={isBusy}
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
          disabled={isBusy}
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
          disabled={isBusy}
        />

        <Button type="submit" variant="primary" fullWidth disabled={isBusy}>
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <AuthDivider />

      <GoogleAuthButton
        onClick={handleGoogleSignIn}
        disabled={isBusy}
        loading={isGoogleSubmitting}
      />
    </AuthLayout>
  );
}
