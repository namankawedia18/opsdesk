export function CheckboxField({ id, name, label, checked, onChange }) {
  return (
    <label className="auth-checkbox-label" htmlFor={id}>
      <input
        id={id}
        name={name ?? id}
        type="checkbox"
        className="auth-checkbox"
        checked={checked}
        onChange={onChange}
      />
      <span>{label}</span>
    </label>
  );
}
