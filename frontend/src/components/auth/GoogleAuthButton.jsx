import { Button } from '../ui/Button.jsx';
import { GoogleIcon } from '../ui/Icons.jsx';

export function GoogleAuthButton({ onClick }) {
  return (
    <Button type="button" variant="google" fullWidth onClick={onClick}>
      <GoogleIcon size={18} />
      <span>Continue with Google</span>
    </Button>
  );
}
