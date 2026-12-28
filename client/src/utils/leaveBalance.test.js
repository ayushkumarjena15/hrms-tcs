import test from 'node:test';
import assert from 'node:assert/strict';
import { ownLeaveBalances } from './leaveBalance.js';

const balances = [
  { type: 'Casual Leave', total: 12, used: 9 },
  { type: 'Sick Leave', total: 12, used: 9 },
];
const leave = (over) => ({ employeeId: 'E1', type: 'Casual Leave', from: '2026-12-01', to: '2026-12-02', status: 'Approved', ...over });

test('counts only the own approved leave of the year', () => {
  const requests = [
    leave(),
    leave({ status: 'Approved (Proxy)', from: '2026-12-31', to: '2027-01-02' }),
    leave({ status: 'Pending' }),
    leave({ status: 'Rejected' }),
    leave({ employeeId: 'E2' }),
  ];
  assert.deepEqual(ownLeaveBalances(balances, requests, 'E1', '2026').map((b) => b.used), [3, 0]);
  assert.deepEqual(ownLeaveBalances(balances, requests, 'E1', '2027').map((b) => b.used), [2, 0]);
});
