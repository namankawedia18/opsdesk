import { Button } from '../ui/Button.jsx';
import { GoogleIcon } from '../ui/Icons.jsx';

export function GoogleAuthButton({
  onClick,
  disabled = false,
  loading = false,
}) {
  return (
    <Button
      type="button"
      variant="google"
      fullWidth
      disabled={disabled || loading}
      onClick={onClick}
    >
      <GoogleIcon size={18} />
      <span>{loading ? 'Signing in with Google...' : 'Continue with Google'}</span>
    </Button>
  );
}
