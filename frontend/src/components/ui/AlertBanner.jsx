import { AlertCircleIcon, InfoCircleIcon } from './Icons.jsx';

export function AlertBanner({ variant = 'info', children }) {
  if (!children) {
    return null;
  }

  const isError = variant === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={[
        'auth-banner',
        isError ? 'auth-banner-error' : 'auth-banner-info',
      ].join(' ')}
    >
      <span className="auth-banner-icon">
        {isError ? <AlertCircleIcon size={16} /> : <InfoCircleIcon size={16} />}
      </span>
      <div>{children}</div>
    </div>
  );
}
