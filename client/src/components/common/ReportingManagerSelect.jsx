import React from 'react';
import { managerChoices } from '../../utils/reportingLine';

const NONE = 'none';

/** The reporting manager of one employee: an ID, null for none, or undefined while nothing is chosen yet. */
export function ReportingManagerSelect({ employee, employees, users, value, onChange, ...rest }) {
  const choices = managerChoices(employees, users, employee?.id);
  const current = value && !choices.some((m) => m.id === value) ? employees.find((e) => e.id === value) : null;

  return (
    <select
      value={value === undefined ? '' : value || NONE}
      onChange={(e) => onChange(e.target.value === NONE ? null : e.target.value)}
      {...rest}
    >
      {value === undefined && <option value="" disabled>-- select who they work under --</option>}
      <option value={NONE}>None (HR Admin decides)</option>
      {current && <option value={current.id}>{current.name} ({current.id}) - cannot approve now</option>}
      {choices.map((m) => (
        <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
      ))}
    </select>
  );
}

/** Shown while the company has nobody who could be a reporting manager. */
export function NoManagerHint({ employees, users }) {
  if (managerChoices(employees, users).length > 0) return null;
  return (
    <small className="reporting-hint">
      There is no manager to choose yet. In the Employee Directory, set someone&apos;s Role / Access to Manager.
    </small>
  );
}
