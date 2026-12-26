import React from 'react';
import { rupees } from '../../utils/money';

/** Horizontal bars with their value beside them. rows: [label, value, highlighted] */
export function Bars({ rows, format = rupees }) {
  const most = Math.max(1, ...rows.map(([, value]) => value));
  return (
    <div className="pay-bars">
      {rows.map(([label, value, highlighted]) => (
        <div key={label} title={`${label}: ${format(value)}`}>
          <span>{label}</span>
          <div><i className={highlighted ? 'strong' : undefined} style={{ width: `${(value / most) * 100}%` }} /></div>
          <strong>{format(value)}</strong>
        </div>
      ))}
    </div>
  );
}

/** One column per month. items: { label, short, value, planned } */
export function Columns({ items, format = rupees, label }) {
  const most = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="pay-columns" role="img" aria-label={`${label}: ${items.map((i) => `${i.label} ${format(i.value)}`).join(', ')}`}>
      {items.map((item) => (
        <div key={item.label} title={`${item.label}: ${format(item.value)}${item.planned ? ' (planned)' : ''}`}>
          <div><i className={item.planned ? 'planned' : undefined} style={{ height: `${(item.value / most) * 100}%` }} /></div>
          <span>{item.short}</span>
        </div>
      ))}
    </div>
  );
}

export function Progress({ part, whole, label }) {
  const percent = whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;
  return (
    <div className="pay-progress" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${percent}%` }} />
    </div>
  );
}
