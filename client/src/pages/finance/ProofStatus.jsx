import React from 'react';

const LOOK = {
  Approved: ['Approved', 'pill-green'],
  Pending: ['Waiting for HR', 'pill-amber'],
  Rejected: ['Sent back', 'pill-red'],
};

export function ProofStatus({ proof }) {
  const [label, className] = LOOK[proof?.status] || ['No proof yet', 'pill-muted'];
  return <span className={className}>{label}</span>;
}
