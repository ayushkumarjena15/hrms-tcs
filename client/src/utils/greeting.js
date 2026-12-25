/** Morning until 11:59 AM, afternoon from 12 PM, evening from 4 PM until midnight. */
export function greetingFor(date) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  return hour < 16 ? 'Good Afternoon' : 'Good Evening';
}
