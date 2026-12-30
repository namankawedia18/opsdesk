import {
  AlertCircleIcon,
  CheckCircleIcon,
  InfoCircleIcon,
} from './Icons.jsx';

const BANNER_CONFIG = {
  info: {
    className: 'auth-banner-info',
    role: 'status',
    Icon: InfoCircleIcon,
  },
  error: {
    className: 'auth-banner-error',
    role: 'alert',
    Icon: AlertCircleIcon,
  },
  success: {
    className: 'auth-banner-success',
    role: 'status',
    Icon: CheckCircleIcon,
  },
};

export function AlertBanner({ variant = 'info', children }) {
  if (!children) {
    return null;
  }

  const config = BANNER_CONFIG[variant] ?? BANNER_CONFIG.info;
  const { Icon } = config;

  return (
    <div role={config.role} className={['auth-banner', config.className].join(' ')}>
      <span className="auth-banner-icon">
        <Icon size={16} />
      </span>
      <div>{children}</div>
    </div>
  );
}
