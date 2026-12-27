import test from 'node:test';
import assert from 'node:assert/strict';
import { managerChoices } from './reportingLine.js';

const person = (id, reportingManagerId = null) => ({ id, reportingManagerId });
const login = (employeeId, role, isActive = true) => ({ employeeId, role, isActive });
const ids = (list) => list.map((e) => e.id);

const employees = [person('E1', 'M1'), person('M1', 'M2'), person('M2'), person('M3'), person('HR')];
const users = [login('E1', 'employee'), login('M1', 'manager'), login('M2', 'manager'), login('M3', 'manager', false), login('HR', 'hr_admin'), login('SA', 'super_admin')];

test('only people who can sign in and approve are offered', () => {
  assert.deepEqual(ids(managerChoices(employees, users, 'E1')), ['M1', 'M2', 'HR']);
  assert.deepEqual(ids(managerChoices(employees, users, undefined)), ['M1', 'M2', 'HR']);
});

test('nobody can report to themselves or to someone in their own team', () => {
  assert.deepEqual(ids(managerChoices(employees, users, 'M2')), ['HR']);
  assert.deepEqual(ids(managerChoices(employees, users, 'M1')), ['M2', 'HR']);
});

test('an old circle in the data does not hang the page', () => {
  const circle = [person('A', 'B'), person('B', 'A'), person('C')];
  assert.deepEqual(ids(managerChoices(circle, [login('A', 'manager'), login('B', 'manager')], 'C')), ['A', 'B']);
});
