import { Link } from 'react-router-dom';
import { AlertBanner } from '../../components/ui/AlertBanner.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ArrowLeftIcon } from '../../components/ui/Icons.jsx';
import { InputField } from '../../components/ui/InputField.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { getFirebaseAuthErrorMessage } from '../../services/authService.js';
import { validateForgotPasswordForm } from '../../utils/validation.js';

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();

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
    },
    validate: validateForgotPasswordForm,
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateOnSubmit()) {
      clearBanner();
      return;
    }

    const targetEmail = values.email.trim();
    setIsSubmitting(true);
    clearBanner();

    try {
      await resetPassword(targetEmail);
      resetForm();
      setBanner({
        variant: 'success',
        message: `Password reset email sent to ${targetEmail}. Check your inbox and spam folder for reset instructions.`,
      });
    } catch (error) {
      setBanner({
        variant: 'error',
        message: getFirebaseAuthErrorMessage(error, 'reset'),
      });
    } finally {
      setIsSubmitting(false);
    }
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
      <AlertBanner variant={banner.variant}>{banner.message}</AlertBanner>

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
          disabled={isSubmitting}
          required
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Sending reset link...' : 'Reset password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
