import { AlertCircleIcon } from './Icons.jsx';

export function InputField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  error,
  hint,
  labelAction,
  endAdornment,
  maxLength,
  required = false,
  disabled = false,
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  const describedBy =
    [error ? errorId : null, hint && !error ? hintId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label className="auth-label" htmlFor={id}>
          {label}
        </label>
        {labelAction}
      </div>

      <div className="auth-input-wrap">
        <input
          id={id}
          name={name ?? id}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={[
            'auth-input',
            endAdornment ? 'has-end-adornment' : '',
            error ? 'is-invalid' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />
        {endAdornment}
      </div>

      {error ? (
        <p id={errorId} className="auth-field-error" role="alert">
          <AlertCircleIcon size={14} />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="auth-field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
