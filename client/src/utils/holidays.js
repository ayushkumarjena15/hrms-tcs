const DAY_MS = 24 * 60 * 60 * 1000;

export const HOLIDAY_TYPES = {
  Fixed: { label: 'Fixed', pill: 'pill-green-soft', card: 'hol-fixed' },
  Optional: { label: 'Optional', pill: 'pill-amber', card: 'hol-optional' },
  Professional: { label: 'Professional day', pill: 'pill-blue-soft', card: 'hol-professional' },
};

export const holidayType = (holiday) => HOLIDAY_TYPES[holiday.type] || HOLIDAY_TYPES.Fixed;

export function holidayWeekday(holiday) {
  const time = Date.parse(holiday.date);
  return Number.isNaN(time) ? '' : new Date(time).toLocaleDateString('en-IN', { weekday: 'long' });
}

export const isPastHoliday = (holiday) => Date.parse(holiday.date) + DAY_MS <= Date.now();

/** Next holiday first, then the ones already over. */
export function sortHolidays(holidays) {
  const rank = (h) => (isPastHoliday(h) ? 1 : 0);
  return [...holidays].sort(
    (a, b) => rank(a) - rank(b) || (Date.parse(a.date) || Infinity) - (Date.parse(b.date) || Infinity) || a.name.localeCompare(b.name)
  );
}
