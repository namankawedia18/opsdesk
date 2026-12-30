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

const VALID_PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export function validateIncidentTitle(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Incident title is required.';
  }
  if (trimmed.length > 255) {
    return 'Incident title must be 255 characters or fewer.';
  }
  return '';
}

export function validateIncidentDescription(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Incident description is required.';
  }
  return '';
}

export function validateIncidentPriority(value) {
  if (!VALID_PRIORITIES.has(value)) {
    return 'Select a valid priority level.';
  }
  return '';
}

export function validateCreateIncidentForm(values) {
  return {
    title: validateIncidentTitle(values.title),
    description: validateIncidentDescription(values.description),
    priority: validateIncidentPriority(values.priority),
  };
}

export function validateCommentContent(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Comment cannot be empty.';
  }
  if (trimmed.length > 5000) {
    return 'Comment must be 5000 characters or fewer.';
  }
  return '';
}

export function validateCommentForm(values) {
  return {
    content: validateCommentContent(values.content),
  };
}

export function hasValidationErrors(errors) {
  return Object.values(errors).some(Boolean);
}
