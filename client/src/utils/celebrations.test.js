import assert from 'node:assert/strict';
import test from 'node:test';
import { workAnniversaries } from './celebrations.js';

const now = new Date(2026, 11, 25, 9);
const joined = (id, joiningDate) => ({ id, name: id, designation: 'Engineer', joiningDate });

test('lists real work anniversaries of the next 30 days, the nearest first', () => {
  const list = workAnniversaries(
    [joined('jan', '2024-01-10'), joined('today', '2023-12-25'), joined('far', '2020-03-01'), joined('new', '2026-12-26'), joined('none', null)],
    { now }
  );
  assert.deepEqual(list.map((p) => [p.id, p.title, p.when]), [
    ['today', '3 years in the company', 'Today'],
    ['jan', '3 years in the company', '10 Jan'],
  ]);
});
