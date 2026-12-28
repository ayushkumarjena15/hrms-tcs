import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Password box with an eye button that shows or hides what is typed.
 * Pass `shown` and `onShownChange` to let one eye button switch several boxes together.
 */
export default function PasswordInput({ shown, onShownChange, ...props }) {
  const [ownShown, setOwnShown] = useState(false);
  const visible = shown ?? ownShown;
  const setVisible = onShownChange ?? setOwnShown;
  return (
    <span className="auth-input-wrap">
      <input {...props} type={visible ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} required />
      <button
        type="button"
        className="auth-eye-btn"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </span>
  );
}
