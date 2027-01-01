/** Morning until 11:59 AM, afternoon from 12 PM, evening from 4 PM until midnight. withNight: night from 9 PM. */
export function greetingFor(date, withNight = false) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (withNight && hour >= 21) return 'Good Night';
  return hour < 16 ? 'Good Afternoon' : 'Good Evening';
}
