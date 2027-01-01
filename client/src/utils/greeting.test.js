import test from 'node:test';
import assert from 'node:assert/strict';
import { greetingFor } from './greeting.js';

const at = (hour, minute = 0) => new Date(2027, 0, 1, hour, minute);

test('follows the time of day', () => {
  const times = [at(0), at(11, 59), at(12), at(15, 59), at(16), at(20, 59), at(21), at(23, 59)];
  const words = (withNight) => times.map((t) => greetingFor(t, withNight).replace('Good ', ''));
  assert.deepEqual(words(true), ['Morning', 'Morning', 'Afternoon', 'Afternoon', 'Evening', 'Evening', 'Night', 'Night']);
  assert.deepEqual(words(false).slice(-2), ['Evening', 'Evening']);
});
