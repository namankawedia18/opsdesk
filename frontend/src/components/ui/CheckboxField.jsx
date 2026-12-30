export function CheckboxField({
  id,
  name,
  label,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <label className="auth-checkbox-label" htmlFor={id}>
      <input
        id={id}
        name={name ?? id}
        type="checkbox"
        className="auth-checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span>{label}</span>
    </label>
  );
}
