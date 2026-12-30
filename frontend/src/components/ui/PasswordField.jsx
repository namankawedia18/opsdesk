import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from './Icons.jsx';
import { InputField } from './InputField.jsx';

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  placeholder = '••••••••',
  autoComplete,
  error,
  hint,
  labelAction,
  required = false,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <InputField
      id={id}
      name={name}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      placeholder={placeholder}
      autoComplete={autoComplete}
      error={error}
      hint={hint}
      labelAction={labelAction}
      required={required}
      disabled={disabled}
      endAdornment={
        <button
          type="button"
          className="auth-input-toggle"
          disabled={disabled}
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
        </button>
      }
    />
  );
}
