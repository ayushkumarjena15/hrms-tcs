import { classifyLeaveType, expandDateRange } from './attendanceCalendar.js';

/** Leave balances with "used" counted from one person's own approved leave in the given year. */
export function ownLeaveBalances(balances, requests, employeeId, year) {
  const used = {};
  for (const r of requests) {
    if (r.employeeId !== employeeId || !String(r.status).startsWith('Approved')) continue;
    const { id } = classifyLeaveType(r.type);
    used[id] = (used[id] || 0) + expandDateRange(r.from, r.to).filter((day) => day.startsWith(`${year}-`)).length;
  }
  return balances.map((b) => ({ ...b, used: used[classifyLeaveType(b.type).id] || 0 }));
}
