import React from 'react';
import { ROLE_META } from '../../data/roles';

/** "Approved by <name> (Reporting Manager) · 25 Dec 2026". Shows nothing until somebody has decided. */
export default function DecisionNote({ item, verb }) {
  if (!item?.decidedBy) return null;
  const refused = /reject/i.test(item.status);
  const word = verb || (refused ? 'Rejected' : 'Approved');
  const role = ROLE_META[item.decidedRole]?.label;
  const date = item.decidedAt && new Date(item.decidedAt);
  return (
    <div className={`decision-note ${refused ? 'rejected' : ''}`}>
      {word} by <strong>{item.decidedBy}</strong>
      {role && ` (${role})`}
      {date && ` · ${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`}
    </div>
  );
}
