import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthenticatedSession } from '../../components/auth/AuthenticatedSession.jsx';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton.jsx';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { AuthDivider } from '../../components/ui/AuthDivider.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InputField } from '../../components/ui/InputField.jsx';
import { PasswordField } from '../../components/ui/PasswordField.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { getFirebaseAuthErrorMessage } from '../../services/authService.js';
import { validateRegisterForm } from '../../utils/validation.js';

export function RegisterPage() {
  const { user, loading, sessionError, clearSessionError, register, signOut } =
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
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    validate: validateRegisterForm,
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
      await register({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });
      setSessionSuccessMessage('Account created and signed in successfully.');
      resetForm();
    } catch (error) {
      setBanner({
        variant: 'error',
        message: getFirebaseAuthErrorMessage(error, 'register'),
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
        title="Create your OpsDesk account"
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
      title="Create your OpsDesk account"
      subtitle="Set up access to manage and triage IT incidents with your team."
      footer={
        <span>
          Already have an account? <Link to="/login">Sign in</Link>
        </span>
      }
    >
      <AlertBanner variant={activeBanner.variant}>
        {activeBanner.message}
      </AlertBanner>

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
          disabled={isBusy}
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
          disabled={isBusy}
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
          disabled={isBusy}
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
          disabled={isBusy}
          required
        />

        <Button type="submit" variant="primary" fullWidth disabled={isBusy}>
          {isSubmitting ? 'Creating account...' : 'Create account'}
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
