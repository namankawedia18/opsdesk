export function Button({
  type = 'button',
  variant = 'primary',
  fullWidth = false,
  disabled = false,
  onClick,
  children,
}) {
  const variantClass =
    variant === 'google' ? 'auth-btn-google' : 'auth-btn-primary';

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
