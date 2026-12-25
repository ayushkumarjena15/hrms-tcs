import { getTodayYmd, parseDateToYmd } from './attendanceCalendar.js';

const DAY = 24 * 60 * 60 * 1000;

/** People who complete another full year in the company within the next days, the nearest first. */
export function workAnniversaries(employees = [], { now = new Date(), withinDays = 30 } = {}) {
  const [year, month, day] = getTodayYmd(now).split('-').map(Number);
  const today = Date.UTC(year, month - 1, day);

  return employees
    .flatMap((person) => {
      const [joinYear, joinMonth, joinDay] = parseDateToYmd(person.joiningDate).split('-').map(Number);
      if (!joinDay) return [];
      const thisYear = Date.UTC(year, joinMonth - 1, joinDay);
      const next = thisYear >= today ? thisYear : Date.UTC(year + 1, joinMonth - 1, joinDay);
      const years = new Date(next).getUTCFullYear() - joinYear;
      const daysLeft = Math.round((next - today) / DAY);
      if (years < 1 || daysLeft > withinDays) return [];
      const date = new Date(next).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
      return [
        {
          id: person.id,
          name: person.name,
          role: person.designation,
          title: `${years} ${years === 1 ? 'year' : 'years'} in the company`,
          when: daysLeft === 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : date,
          daysLeft,
        },
      ];
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}
