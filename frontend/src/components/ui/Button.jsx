const BUTTON_VARIANT_CLASS = {
  primary: 'auth-btn-primary',
  secondary: 'auth-btn-secondary',
  google: 'auth-btn-google',
};

export function Button({
  type = 'button',
  variant = 'primary',
  fullWidth = false,
  disabled = false,
  onClick,
  children,
}) {
  const variantClass =
    BUTTON_VARIANT_CLASS[variant] ?? BUTTON_VARIANT_CLASS.primary;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={[
        'auth-btn',
        variantClass,
        fullWidth ? 'auth-btn-full' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
}
