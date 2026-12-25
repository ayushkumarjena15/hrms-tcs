import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAttendanceMonth,
  buildAttendanceWeek,
  correctionTimes,
  earliestCorrectionYmd,
  classifyLeaveType,
  expandDateRange,
  getMonthGridMeta,
  parseDateToYmd,
} from './attendanceCalendar.js';

test('classifies only the 4 canonical leave types including Other custom labels', () => {
  assert.equal(classifyLeaveType('Casual Leave').code, 'CL');
  assert.equal(classifyLeaveType('Paternity / Special Leave').code, 'PL');
  assert.equal(classifyLeaveType('Sick Leave').code, 'SL');
  assert.equal(classifyLeaveType('Other').code, 'OTH');
  assert.equal(classifyLeaveType('Other (Marriage)').code, 'OTH');
});

test('parses flexible holiday and ISO date formats without day shift', () => {
  assert.equal(parseDateToYmd('25 Dec 2026'), '2026-12-25');
  assert.equal(parseDateToYmd('08 Nov 2026'), '2026-11-08');
  assert.equal(parseDateToYmd('2026-12-21'), '2026-12-21');
  assert.deepEqual(expandDateRange('18 Nov 2026', '20 Nov 2026'), [
    '2026-11-18',
    '2026-11-19',
    '2026-11-20',
  ]);
});

test('computes real Monday-first weekday alignment across Oct–Dec 2026 and Jan 2027', () => {
  assert.equal(getMonthGridMeta(2026, 9).leadingEmpty, 3); // Oct 1, 2026 is Thu
  assert.equal(getMonthGridMeta(2026, 10).leadingEmpty, 6); // Nov 1, 2026 is Sun
  assert.equal(getMonthGridMeta(2026, 11).leadingEmpty, 1); // Dec 1, 2026 is Tue
  assert.equal(getMonthGridMeta(2027, 0).leadingEmpty, 4); // Jan 1, 2027 is Fri
});

test('overlays 4 leave types, pending vs approved, and ignores rejected requests', () => {
  const leaveRequests = [
    { id: 'L1', employeeId: 'EMP1001', employee: 'Ayush', type: 'Casual Leave', from: '2026-12-07', to: '2026-12-08', days: 2, status: 'Approved' },
    { id: 'L2', employeeId: 'EMP1001', employee: 'Ayush', type: 'Paternity / Special Leave', from: '2026-12-10', to: '2026-12-10', days: 1, status: 'Pending' },
    { id: 'L3', employeeId: 'EMP1001', employee: 'Ayush', type: 'Sick Leave', from: '2026-12-15', to: '2026-12-15', days: 1, status: 'Approved' },
    { id: 'L4', employeeId: 'EMP1001', employee: 'Ayush', type: 'Other (Marriage)', from: '2026-12-21', to: '2026-12-22', days: 2, status: 'Pending' },
    { id: 'L5', employeeId: 'EMP1001', employee: 'Ayush', type: 'Casual Leave', from: '2026-12-16', to: '2026-12-16', days: 1, status: 'Rejected' },
    { id: 'L6', employeeId: 'EMP1002', employee: 'Siddharth', type: 'Other', from: '2026-12-23', to: '2026-12-23', days: 1, status: 'Approved' },
  ];

  const personalCal = buildAttendanceMonth({
    monthKey: '2026-12',
    todayYmd: '2026-12-25',
    cityScope: 'Gurugram',
    currentEmployeeId: 'EMP1001',
    personaName: 'Ayush',
    includeAllTeam: false,
    leaveRequests,
  });

  assert.equal(personalCal.days[6].status, 'leave-cl'); // 7 Dec
  assert.equal(personalCal.days[6].isPendingLeave, false);
  assert.equal(personalCal.days[9].status, 'leave-pl'); // 10 Dec
  assert.equal(personalCal.days[9].isPendingLeave, true);
  assert.equal(personalCal.days[14].status, 'leave-sl'); // 15 Dec
  assert.equal(personalCal.days[15].status, 'noRecord'); // 16 Dec Rejected ignored
  assert.equal(personalCal.days[20].status, 'leave-oth'); // 21 Dec Other (Marriage)
  assert.equal(personalCal.days[22].status, 'noRecord'); // 23 Dec belongs to Siddharth, hidden in personal view
  assert.deepEqual(personalCal.stats.leaveByType, { CL: 2, PL: 1, SL: 1, OTH: 2 });

  const teamCal = buildAttendanceMonth({
    monthKey: '2026-12',
    todayYmd: '2026-12-25',
    currentEmployeeId: 'EMP1001',
    includeAllTeam: true,
    leaveRequests,
  });
  assert.equal(teamCal.days[22].status, 'leave-oth');
  assert.equal(teamCal.days[22].primaryLeave.employee, 'Siddharth');
});

test('overlays fixed/optional holidays by city and keeps professional days as open working days', () => {
  const holidays = [
    { id: 'h-xmas', name: 'Christmas Day', date: '25 Dec 2026', city: 'All Cities', type: 'Fixed' },
    { id: 'h-blr', name: 'Kannada Rajyotsava', date: '01 Dec 2026', city: 'Bengaluru', type: 'Fixed' },
    { id: 'h-pro', name: 'Engineering Appreciation Day', date: '18 Dec 2026', city: 'All Cities', type: 'Professional' },
  ];

  const gurugramCal = buildAttendanceMonth({
    monthKey: '2026-12',
    todayYmd: '2026-12-25',
    cityScope: 'Gurugram',
    holidays,
  });

  assert.equal(gurugramCal.days[24].status, 'holiday'); // 25 Dec Christmas
  assert.equal(gurugramCal.days[24].holiday.name, 'Christmas Day');
  assert.equal(gurugramCal.days[0].status, 'noRecord'); // Bengaluru-only Dec 1 is not Gurugram off
  assert.equal(gurugramCal.days[17].status, 'noRecord'); // Professional day keeps office open
  assert.equal(gurugramCal.days[17].professionalList.length, 1);

  const blrCal = buildAttendanceMonth({
    monthKey: '2026-12',
    todayYmd: '2026-12-25',
    cityScope: 'Bengaluru',
    holidays,
  });
  assert.equal(blrCal.days[0].status, 'holiday');
});

test('applies live punches and approved regularizations over baseline days', () => {
  const cal = buildAttendanceMonth({
    monthKey: '2026-10',
    todayYmd: '2026-12-25',
    cityScope: 'Gurugram',
    currentEmployeeId: 'EMP1001',
    regularizations: [
      { id: 'REG-1', employeeId: 'EMP1001', dates: ['2026-10-26'], session: 'Full Day', status: 'Approved' },
    ],
    punchLogs: [
      { employeeId: 'EMP1001', action: 'Check-In', time: '10:30 AM', punchDate: '2026-10-22' },
      { employeeId: 'EMP1001', action: 'Check-Out', time: '06:30 PM', punchDate: '2026-10-22' },
      { employeeId: 'EMP1001', action: 'Check-In', time: '09:30 AM', punchDate: '2026-10-23', isProxy: true, proxyByName: 'Test Manager' },
      { employeeId: 'EMP1001', action: 'Check-Out', time: '06:30 PM', punchDate: '2026-10-23', isProxy: true, proxyByName: 'Test Manager' },
    ],
  });

  assert.equal(cal.days[25].status, 'present'); // 26 Oct regularized
  assert.equal(cal.days[21].status, 'late'); // 22 Oct checked in at 10:30 AM
  assert.equal(cal.days[21].hours, '8h 00m');
  assert.equal(cal.days[22].status, 'present'); // 23 Oct proxy punch
  assert.equal(cal.days[22].hours, '9h 00m');
  assert.ok(cal.days[22].note.includes('Proxy (Test Manager)'));
});

test('shows only saved attendance and the time worked on each day', () => {
  const build = (extra) =>
    buildAttendanceMonth({
      monthKey: '2026-12',
      todayYmd: '2026-12-10',
      nowMinutes: 15 * 60 + 5,
      attendanceDays: [
        { date: '2026-12-02', inTime: '09:00 AM', outTime: '06:00 PM' },
        { date: '2026-12-04', inTime: '10:30 AM', outTime: '05:45 PM' },
        { date: '2026-12-07', inTime: '09:10 AM' },
      ],
      punchLogs: [{ action: 'Check-Out', time: '06:20 PM', punchDate: '2026-12-08' }, { action: 'Check-In', time: '09:20 AM', punchDate: '2026-12-08' }],
      ...extra,
    });
  const cal = build();
  const worked = (day) => cal.days[day - 1].worked;
  assert.equal(worked(1), 'No record'); // before the first recorded day
  assert.equal(worked(2), '9h 00m');
  assert.equal(worked(3), 'Absent');
  assert.equal(worked(4), '7h 15m');
  assert.equal(worked(5), 'Weekly off');
  assert.equal(worked(7), 'No punch out');
  assert.equal(worked(8), '9h 00m');
  assert.equal(worked(10), 'No punch yet');
  assert.equal(worked(11), 'Upcoming');
  assert.deepEqual([cal.stats.present, cal.stats.late, cal.stats.absent], [3, 1, 2]);

  assert.equal(build({ punchState: { checkInTime: '09:00 AM' } }).days[9].worked, '6h 05m'); // still working
  const fixed = build({
    regularizations: [
      { mode: 'interval', dates: ['2026-12-03', '2026-12-09'], session: 'Full Day', status: 'Approved' },
    ],
  });
  assert.deepEqual([3, 4, 7, 9].map((d) => fixed.days[d - 1].worked), ['8h 00m', '7h 15m', '8h 00m', '8h 00m']);
  assert.equal(buildAttendanceMonth({ monthKey: '2026-12', todayYmd: '2026-12-10' }).stats.present, 0);
});

test('builds the running week across two months, with hours and places', () => {
  const week = buildAttendanceWeek({
    todayYmd: '2026-12-02', // Wednesday
    nowMinutes: 12 * 60,
    attendanceDays: [
      { date: '2026-11-30', inTime: '09:00 AM', outTime: '05:30 PM', inPlace: 'Gurugram Office', outPlace: 'Near Sector 24, Gurugram, Haryana' },
    ],
    punchState: { checkInTime: '10:00 AM' },
  });
  assert.deepEqual(week.map((d) => d.ymd.slice(5)), ['11-30', '12-01', '12-02', '12-03', '12-04', '12-05', '12-06']);
  assert.deepEqual(week.map((d) => d.workedMinutes), [510, null, 120, null, null, null, null]);
  assert.deepEqual(week.map((d) => d.status), ['present', 'absent', 'present', 'upcoming', 'upcoming', 'weeklyOff', 'weeklyOff']);
  assert.equal(week[0].punch.outPlace, 'Near Sector 24, Gurugram, Haryana');
  assert.equal(week[1].punch, null);
});

test('an accepted correction replaces the punched time, a waiting or rejected one changes nothing', () => {
  const build = (regularizations) =>
    buildAttendanceMonth({
      monthKey: '2026-12',
      todayYmd: '2026-12-10',
      currentEmployeeId: 'EMP1',
      attendanceDays: [
        { date: '2026-12-08', inTime: '11:20 AM', outTime: '01:00 PM' },
        { date: '2026-12-09', inTime: '09:30 AM' },
      ],
      regularizations: regularizations.map((r) => ({ mode: 'single', employeeId: 'EMP1', status: 'Approved', ...r })),
    }).days;

  for (const status of ['Pending', 'Rejected']) {
    const day = build([{ dates: ['2026-12-08'], inTime: '09:30 AM', status }])[7];
    assert.deepEqual([day.inTime, day.hours, day.status, day.isCorrected], ['11:20 AM', '1h 40m', 'late', false]);
  }
  // Two requests for the same day, the newest first. Another person's request never counts.
  const [eighth, ninth] = build([
    { dates: ['2026-12-08'], outTime: '06:30 PM', decidedBy: 'Asha' },
    { dates: ['2026-12-08'], inTime: '09:30 AM', outTime: '05:00 PM', decidedBy: 'Ravi' },
    { dates: ['2026-12-09'], outTime: '06:00 PM', decidedBy: 'Asha' },
    { dates: ['2026-12-09'], outTime: '11:00 PM', employeeId: 'EMP2' },
  ]).slice(7, 9);
  assert.deepEqual([eighth.inTime, eighth.outTime, eighth.hours, eighth.status], ['09:30 AM', '06:30 PM', '9h 00m', 'present']);
  assert.match(eighth.note, /^Corrected, approved by Asha/);
  assert.deepEqual([ninth.inTime, ninth.outTime, ninth.hours], ['09:30 AM', '06:00 PM', '8h 30m']);
});

test('a correction is possible for the allowed number of working days', () => {
  assert.equal(earliestCorrectionYmd('2026-12-23', 48), '2026-12-21'); // Wednesday
  assert.equal(earliestCorrectionYmd('2026-12-21', 48), '2026-12-17'); // Monday, over the weekend
  assert.equal(earliestCorrectionYmd('2026-12-20', 24), '2026-12-17'); // Sunday
});

test('says what a correction changes', () => {
  assert.equal(correctionTimes({ mode: 'single', punchedIn: '11:20 AM', inTime: '09:30 AM', outTime: '06:00 PM' }), 'In: 11:20 AM → 09:30 AM · Out: no punch → 06:00 PM');
  assert.equal(correctionTimes({ mode: 'interval', dates: ['a', 'b'], inTime: '09:30 AM' }), 'In: 09:30 AM');
});
