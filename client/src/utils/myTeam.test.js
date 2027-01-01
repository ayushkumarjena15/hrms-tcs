import test from 'node:test';
import assert from 'node:assert/strict';
import { teamOf } from './myTeam.js';

const person = (id, over) => ({ id, reportingManagerId: 'M1', status: 'Not In Yet', ...over });
const punch = (employeeId, action, time) => ({ employeeId, action, time, location: 'Gurugram' });

test('shows only the own team with status, times and waiting requests', () => {
  const rows = teamOf('M1', {
    employees: [
      person('A', { status: 'Late', checkIn: '10:20 AM' }),
      person('B', { status: 'Present', checkIn: '09:00 AM' }),
      person('C', { status: 'On Leave' }),
      person('D'),
      person('E'),
      person('X', { reportingManagerId: 'M2' }),
      person('M1', { reportingManagerId: null }),
    ],
    teamPunches: [punch('B', 'Check-Out', '06:00 PM'), punch('B', 'Check-In', '09:05 AM'), punch('A', 'Check-In', '10:20 AM')],
    offboardingRequests: [
      { employeeId: 'D', status: 'Approved for Relieving', lastWorkingDay: '2020-01-01' },
      { employeeId: 'E', status: 'Pending L1 Reporting Manager', lastWorkingDay: '2020-01-01' },
    ],
    waitingLists: [
      { menu: 'leaves', label: 'leave', list: [{ employeeId: 'A', status: 'Pending' }, { employeeId: 'A', status: 'Approved' }] },
      { menu: 'attendance', label: 'attendance', list: [{ employeeId: 'B', status: 'Approved' }] },
    ],
  });
  assert.deepEqual(rows.map((r) => [r.id, r.now.label, r.inTime, r.outTime, r.employment, r.waiting]), [
    ['A', 'Working now', '10:20 AM', '', 'active', [{ menu: 'leaves', label: 'leave', count: 1 }]],
    ['B', 'Work finished', '09:00 AM', '06:00 PM', 'active', []],
    ['C', 'On Leave', '', '', 'active', []],
    ['D', '—', '', '', 'exited', []],
    ['E', 'Not In Yet', '', '', 'notice', []],
  ]);
  assert.deepEqual(teamOf('', { employees: [person('Z', { reportingManagerId: '' })], teamPunches: [], offboardingRequests: [], waitingLists: [] }), []);
});
