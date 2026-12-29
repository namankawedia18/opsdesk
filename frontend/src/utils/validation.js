const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid work email address.';
  }
  return '';
}

export function validateFullName(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < 2) {
    return 'Full name must be at least 2 characters.';
  }
  return '';
}

export function validatePassword(value, { enforcePolicy = false } = {}) {
  if (!value) {
    return 'Password is required.';
  }
  if (enforcePolicy) {
    if (value.length < 8) {
      return 'Password must be at least 8 characters.';
    }
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
      return 'Password must include at least one letter and one number.';
    }
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) {
    return 'Please confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return '';
}

export function validateLoginForm(values) {
  const errors = {
    email: validateEmail(values.email),
    password: validatePassword(values.password),
  };
  return errors;
}

export function validateRegisterForm(values) {
  return {
    fullName: validateFullName(values.fullName),
    email: validateEmail(values.email),
    password: validatePassword(values.password, { enforcePolicy: true }),
    confirmPassword: validateConfirmPassword(
      values.password,
      values.confirmPassword,
    ),
  };
}

export function validateForgotPasswordForm(values) {
  return {
    email: validateEmail(values.email),
  };
}

export function hasValidationErrors(errors) {
  return Object.values(errors).some(Boolean);
}
