import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { PASSWORD_RULES } from '../../utils/passwordRules';

/** All rules with their result. Leave out currentPassword where there is no old password. */
function checkPassword({ password, confirmPassword, currentPassword }) {
  const checks = PASSWORD_RULES.map(({ id, label, test }) => ({ id, label, ok: test(password) }));
  if (currentPassword !== undefined) {
    checks.push({ id: 'new', label: 'Not the old password', ok: password !== '' && password !== currentPassword });
  }
  checks.push({ id: 'match', label: 'Both passwords match', ok: password !== '' && password === confirmPassword });
  return checks;
}

export const isPasswordReady = (form) => checkPassword(form).every((check) => check.ok);

export default function PasswordChecklist(form) {
  return (
    <ul className="pw-checklist" aria-label="Password rules">
      {checkPassword(form).map(({ id, label, ok }) => (
        <li key={id} className={ok ? 'ok' : 'missing'}>
          {ok ? <CheckCircle2 size={14} aria-label="Done:" /> : <XCircle size={14} aria-label="Missing:" />}
          {label}
        </li>
      ))}
    </ul>
  );
}
