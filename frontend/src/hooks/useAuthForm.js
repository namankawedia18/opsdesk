import { useState } from 'react';
import { hasValidationErrors } from '../utils/validation.js';

export function useAuthForm({ initialValues, validate }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;
    const nextValues = { ...values, [name]: nextValue };

    setValues(nextValues);
    if (statusMessage) {
      setStatusMessage('');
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

  return {
    values,
    errors,
    statusMessage,
    setStatusMessage,
    handleChange,
    handleBlur,
    validateOnSubmit,
  };
}
