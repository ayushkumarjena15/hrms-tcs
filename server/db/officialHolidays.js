/**
 * Official holidays for 2027. client/src/data/officialHolidays.js is a copy of this file: change both together.
 * Central: DoPT O.M. 12/2/2023-JCA, 16 July 2026 (17 gazetted, 32 restricted).
 * Haryana: notification 28/67/2008-1HR-I, 16 December 2026. Karnataka: DPAR 12 HHL 2026, 21 November 2026.
 * Eid, Muharram and Milad dates can move by a day with the moon.
 */
const YEAR = 2027;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const LISTS = [
  {
    city: 'All Cities', type: 'Fixed', govtClause: 'Central Government (Gazetted)', icon: 'national',
    days: [
      ['01-26', 'Republic Day'],
      ['03-10', 'Id-ul-Fitr', 'diwali'],
      ['03-23', 'Holi', 'diwali'],
      ['03-26', 'Good Friday', 'christmas'],
      ['04-15', 'Ram Navami', 'diwali'],
      ['04-19', 'Mahavir Jayanti', 'diwali'],
      ['05-17', 'Id-ul-Zuha (Bakrid)', 'diwali'],
      ['05-20', 'Buddha Purnima', 'diwali'],
      ['06-16', 'Muharram', 'diwali'],
      ['08-15', 'Independence Day'],
      ['08-15', 'Milad-un-Nabi (Id-e-Milad)', 'diwali'],
      ['08-25', 'Janmashtami', 'diwali'],
      ['10-02', 'Mahatma Gandhi Jayanti'],
      ['10-09', 'Dussehra (Vijaya Dashami)', 'diwali'],
      ['10-29', 'Diwali (Deepavali)', 'diwali'],
      ['11-14', 'Guru Nanak Jayanti', 'diwali'],
      ['12-25', 'Christmas Day', 'christmas'],
    ],
  },
  {
    city: 'All Cities', type: 'Optional', govtClause: 'Central Government (Restricted)', icon: 'diwali',
    days: [
      ['01-01', "New Year's Day", 'newyear'],
      ['01-14', 'Makar Sankranti / Magha Bihu'],
      ['01-15', "Pongal / Guru Gobind Singh's Birthday"],
      ['02-11', 'Basant Panchami'],
      ['02-19', 'Shivaji Jayanti'],
      ['02-20', 'Guru Ravidas Jayanti'],
      ['03-02', 'Swami Dayananda Saraswati Jayanti'],
      ['03-05', 'Jamat-ul-Vida'],
      ['03-06', 'Maha Shivratri'],
      ['03-22', 'Holika Dahan / Dolyatra'],
      ['03-28', 'Easter Sunday', 'christmas'],
      ['04-14', 'Dr. Ambedkar Jayanti / Vaisakhi / Vishu'],
      ['04-15', 'Vaisakhadi / Bahag Bihu'],
      ['05-09', "Rabindranath Tagore's Birthday"],
      ['07-05', 'Rath Yatra'],
      ['08-15', 'Parsi New Year (Navroz)'],
      ['08-17', 'Raksha Bandhan'],
      ['09-12', 'Onam'],
      ['10-06', 'Dussehra (Saptami)'],
      ['10-07', 'Dussehra (Mahashtami)'],
      ['10-08', 'Dussehra (Mahanavami)'],
      ['10-15', 'Maharishi Valmiki Jayanti'],
      ['10-18', 'Karwa Chauth'],
      ['10-28', 'Naraka Chaturdashi'],
      ['10-30', 'Govardhan Puja'],
      ['10-31', 'Bhai Dooj'],
      ['11-04', 'Chhath Puja'],
      ['11-24', "Guru Teg Bahadur's Martyrdom Day"],
      ['12-12', "Hazrat Ali's Birthday"],
      ['12-24', 'Christmas Eve', 'christmas'],
    ],
  },
  { city: 'Gurugram', type: 'Fixed', govtClause: 'Haryana State (Public)', icon: 'national', days: [['11-01', 'Haryana Day']] },
  {
    city: 'Gurugram', type: 'Optional', govtClause: 'Haryana State List', icon: 'diwali',
    days: [
      ['04-07', 'Navratri Begins / Cheti Chand'],
      ['05-08', 'Parshuram Jayanti'],
      ['05-24', 'Maharishi Kashyap Jayanti'],
      ['06-07', 'Maharana Pratap Jayanti'],
      ['06-08', "Guru Arjan Dev's Martyrdom Day"],
      ['06-18', 'Sant Kabir Jayanti'],
      ['07-31', 'Shaheed Udham Singh Martyrdom Day', 'national'],
      ['08-04', 'Hariyali Teej'],
      ['09-04', 'Ganesh Chaturthi'],
      ['09-23', "Haryana War Heroes' Martyrdom Day", 'national'],
      ['09-30', 'Maharaja Agrasen Jayanti'],
      ['10-30', 'Vishwakarma Day'],
      ['12-24', 'Guru Brahmanand Jayanti'],
      ['12-26', 'Shaheed Udham Singh Jayanti', 'national'],
    ],
  },
  {
    city: 'Bengaluru', type: 'Fixed', govtClause: 'Karnataka State (General)', icon: 'national',
    days: [
      ['01-15', 'Makara Sankranti', 'diwali'],
      ['04-07', 'Ugadi', 'diwali'],
      ['05-01', 'Labour Day'],
      ['09-04', 'Varasiddhi Vinayaka Vrata (Ganesh Chaturthi)', 'diwali'],
      ['11-01', 'Kannada Rajyotsava'],
    ],
  },
  {
    city: 'Bengaluru', type: 'Optional', govtClause: 'Karnataka State List', icon: 'diwali',
    days: [
      ['02-15', 'Madhva Navami'],
      ['05-10', 'Ramanujacharya Jayanti'],
      ['05-11', 'Shankaracharya Jayanti'],
      ['08-13', 'Varamahalakshmi Vrata'],
      ['09-03', 'Swarna Gowri Vrata'],
      ['09-08', 'Kanyamariamma Jayanti (Monthi Fest)'],
      ['09-15', 'Narayana Guru Jayanti'],
      ['09-17', 'Vishwakarma Jayanti'],
      ['09-29', 'Mahalaya Amavasya'],
      ['10-18', 'Tula Sankramana'],
      ['10-30', 'Deepavali (Balipadyami)'],
      ['11-16', 'Kanakadasa Jayanti'],
    ],
  },
  {
    city: 'Mumbai', type: 'Fixed', govtClause: 'Maharashtra State', icon: 'national',
    days: [
      ['04-07', 'Gudi Padwa', 'diwali'],
      ['05-01', 'Maharashtra Day'],
      ['09-04', 'Ganesh Chaturthi', 'diwali'],
    ],
  },
  {
    // Marked in the office, which stays open. Not days off.
    city: 'All Cities', type: 'Professional', govtClause: 'Observed at work, office open', icon: 'professional',
    days: [
      ['01-12', 'National Youth Day'],
      ['02-28', 'National Science Day'],
      ['03-04', 'National Safety Day'],
      ['03-05', 'Employee Appreciation Day'],
      ['03-08', "International Women's Day"],
      ['04-07', 'World Health Day'],
      ['04-28', 'World Day for Safety and Health at Work'],
      ['05-11', 'National Technology Day'],
      ['05-20', 'International Human Resources Day'],
      ['06-05', 'World Environment Day'],
      ['06-21', 'International Day of Yoga'],
      ['07-15', 'World Youth Skills Day'],
      ['09-15', "Engineers' Day"],
      ['10-10', 'World Mental Health Day'],
      ['10-31', 'National Unity Day'],
      ['11-19', "International Men's Day"],
      ['11-26', 'Constitution Day'],
      ['12-03', 'International Day of Persons with Disabilities'],
    ],
  },
];

export const OFFICIAL_HOLIDAYS = LISTS.flatMap(({ days, ...list }) =>
  days.map(([key, name, icon]) => {
    const [month, day] = key.split('-').map(Number);
    const monthName = MONTHS[month - 1];
    return {
      ...list,
      name,
      date: `${String(day).padStart(2, '0')} ${monthName.slice(0, 3)} ${YEAR}`,
      month: monthName,
      icon: icon || list.icon,
    };
  })
).map((holiday, i) => ({ id: `official-${YEAR}-${i + 1}`, ...holiday }));
