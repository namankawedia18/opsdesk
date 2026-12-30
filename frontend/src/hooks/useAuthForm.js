import { useState } from 'react';
import { hasValidationErrors } from '../utils/validation.js';

const EMPTY_BANNER = { variant: 'info', message: '' };

export function useAuthForm({ initialValues, validate }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [banner, setBanner] = useState(EMPTY_BANNER);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;
    const nextValues = { ...values, [name]: nextValue };

    setValues(nextValues);
    if (banner.message) {
      setBanner(EMPTY_BANNER);
    }

    if (touched[name] || (name === 'password' && touched.confirmPassword)) {
      const nextErrors = validate(nextValues);
      setErrors((prev) => ({
        ...prev,
        [name]: nextErrors[name] || '',
        ...(name === 'password' && touched.confirmPassword
          ? { confirmPassword: nextErrors.confirmPassword || '' }
          : {}),
      }));
    }
  }

  function handleBlur(event) {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextErrors = validate(values);
    setErrors((prev) => ({ ...prev, [name]: nextErrors[name] || '' }));
  }

  function validateOnSubmit() {
    const allTouched = Object.keys(values).reduce(
      (acc, key) => ({ ...acc, [key]: true }),
      {},
    );
    setTouched(allTouched);

    const nextErrors = validate(values);
    setErrors(nextErrors);
    return !hasValidationErrors(nextErrors);
  }

  function clearBanner() {
    setBanner(EMPTY_BANNER);
  }

  function resetForm() {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  }

  return {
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
  };
}
