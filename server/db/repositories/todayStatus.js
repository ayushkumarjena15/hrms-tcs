import { getTodayDateKey, parseJsonSafe } from '../mappers.js';

const LATE_FROM = '10:15';

/** "09:05 AM" → "09:05", "01:20 PM" → "13:20" */
function to24Hour(time) {
  const [, hour, minute, half] = String(time).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i) || [];
  if (!hour) return '';
  const hours = (Number(hour) % 12) + (half.toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${minute}`;
}

function isToday(text) {
  const now = new Date();
  return new Date(text).toDateString() === now.toDateString();
}

function coversDay({ mode, dates }, day) {
  const days = parseJsonSafe(dates, []);
  return mode === 'interval' ? days[0] <= day && day <= days[1] : days.includes(day);
}

/** Adds how each person stands today, worked out from punches, accepted corrections, approved leave and holidays. */
export async function addTodayStatus(driver, companyId, people) {
  const today = getTodayDateKey();
  const [punches, corrections, leaves, holidays] = await Promise.all([
    driver.all(
      `SELECT l.employee_id, l.event_time FROM punch_logs l JOIN employees e ON e.id = l.employee_id
       WHERE e.company_id = $1 AND l.punch_date = $2 AND l.action = 'Check-In'`,
      [companyId, today]
    ),
    driver.all(
      `SELECT employee_id, mode, dates, in_time FROM attendance_regularizations
       WHERE company_id = $1 AND status = 'Approved' AND in_time <> '' ORDER BY decided_at`,
      [companyId]
    ),
    driver.all(
      `SELECT employee_id FROM leave_requests
       WHERE company_id = $1 AND status LIKE 'Approved%' AND from_date <= $2 AND to_date >= $2`,
      [companyId, today]
    ),
    driver.all("SELECT holiday_date, city FROM holidays WHERE company_id = $1 AND holiday_type = 'Fixed'", [companyId]),
  ]);

  const checkIns = new Map(punches.map((p) => [p.employee_id, p.event_time]));
  corrections.filter((c) => coversDay(c, today)).forEach((c) => checkIns.set(c.employee_id, c.in_time));
  const onLeave = new Set(leaves.map((l) => l.employee_id));
  const holidayCities = new Set(holidays.filter((h) => isToday(h.holiday_date)).map((h) => h.city));
  const isWeekend = [0, 6].includes(new Date().getDay());

  return people.map((person) => {
    const checkIn = checkIns.get(person.id) || null;
    let status = 'Not In Yet';
    if (checkIn) status = to24Hour(checkIn) >= LATE_FROM ? 'Late' : 'Present';
    else if (onLeave.has(person.id)) status = 'On Leave';
    else if (holidayCities.has('All Cities') || holidayCities.has(person.city)) status = 'Holiday';
    else if (isWeekend) status = 'Weekly Off';
    return { ...person, status, checkIn };
  });
}
