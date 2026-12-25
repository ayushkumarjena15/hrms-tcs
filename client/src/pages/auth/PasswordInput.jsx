import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Password box with an eye button that shows or hides what is typed. */
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="auth-input-wrap">
      <input {...props} type={visible ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} required />
      <button
        type="button"
        className="auth-eye-btn"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </span>
  );
}
