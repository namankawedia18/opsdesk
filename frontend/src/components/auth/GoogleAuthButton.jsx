import { Button } from '../ui/Button.jsx';
import { GoogleIcon } from '../ui/Icons.jsx';

export function GoogleAuthButton({ onClick, disabled = false }) {
  return (
    <Button
      type="button"
      variant="google"
      fullWidth
      disabled={disabled}
      onClick={onClick}
    >
      <GoogleIcon size={18} />
      <span>Continue with Google</span>
    </Button>
  );
}
