import React from 'react';
import { LEAVE_TYPE_META } from '../../utils/attendanceCalendar';

const formatDays = (value) => String(Math.round(value * 10) / 10);

/** One row for each leave type: how much is left, as a number and as a bar. */
export default function LeaveBalanceRows({ leaveBalances = [], onApply }) {
  return (
    <div className="leave-rows">
      {leaveBalances.map((leave) => {
        const total = Number(leave.total) + Number(leave.carryForward || 0);
        const used = Number(leave.used);
        const left = Math.max(0, total - used);
        const leftPct = total > 0 ? Math.min(100, (left / total) * 100) : 0;
        const color = LEAVE_TYPE_META[String(leave.code).toLowerCase()]?.dotColor || '#0369a1';
        return (
          <button
            key={leave.id}
            type="button"
            className="leave-row"
            style={{ '--leave-color': color }}
            onClick={onApply}
            title={`Apply for ${leave.type}`}
          >
            <span className="leave-row-code">{leave.code}</span>
            <span className="leave-row-main">
              <span className="leave-row-top">
                <span className="leave-row-name">{leave.type}</span>
                <span className="leave-row-used">
                  {formatDays(used)} of {formatDays(total)} used
                </span>
              </span>
              <span className="leave-row-track">
                <span style={{ width: `${leftPct}%` }} />
              </span>
            </span>
            <span className="leave-row-left">
              <strong>{formatDays(left)}</strong> days left
            </span>
          </button>
        );
      })}
    </div>
  );
}
