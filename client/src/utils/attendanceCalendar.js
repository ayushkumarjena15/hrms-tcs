const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_INDEX_BY_NAME = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

export const LEAVE_TYPE_ORDER = ['cl', 'pl', 'sl', 'oth'];

export const LEAVE_TYPE_META = {
  cl: {
    id: 'cl',
    code: 'CL',
    key: 'leave-cl',
    label: 'Casual Leave',
    shortLabel: 'Casual',
    className: 'leave-cl',
    pillClass: 'pill-leave-cl',
    dotColor: '#2563eb',
  },
  pl: {
    id: 'pl',
    code: 'PL',
    key: 'leave-pl',
    label: 'Paternity / Special Leave',
    shortLabel: 'Paternity / Special',
    className: 'leave-pl',
    pillClass: 'pill-leave-pl',
    dotColor: '#4f46e5',
  },
  sl: {
    id: 'sl',
    code: 'SL',
    key: 'leave-sl',
    label: 'Sick Leave',
    shortLabel: 'Sick',
    className: 'leave-sl',
    pillClass: 'pill-leave-sl',
    dotColor: '#be185d',
  },
  oth: {
    id: 'oth',
    code: 'OTH',
    key: 'leave-oth',
    label: 'Other',
    shortLabel: 'Other',
    className: 'leave-oth',
    pillClass: 'pill-leave-oth',
    dotColor: '#0f766e',
  },
};

export function classifyLeaveType(typeStr = '') {
  const norm = String(typeStr || '').trim().toLowerCase();
  if (norm === 'pl' || norm.includes('paternity') || norm.includes('special')) return LEAVE_TYPE_META.pl;
  if (norm === 'sl' || norm.includes('sick')) return LEAVE_TYPE_META.sl;
  if (norm === 'cl' || norm.includes('casual')) return LEAVE_TYPE_META.cl;
  return LEAVE_TYPE_META.oth;
}

export function formatYmd(year, monthIndex0, day) {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatMonthKey(year, monthIndex0) {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}`;
}

export function parseMonthKey(monthKey) {
  const match = String(monthKey || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return { year: 2026, monthIndex0: 11 };
  return { year: Number(match[1]), monthIndex0: Math.max(0, Math.min(11, Number(match[2]) - 1)) };
}

export function shiftMonthKey(monthKey, deltaMonths) {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const dt = new Date(Date.UTC(year, monthIndex0 + deltaMonths, 1));
  return formatMonthKey(dt.getUTCFullYear(), dt.getUTCMonth());
}

export function getTodayYmd(now = new Date()) {
  return formatYmd(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getMonthLabel(year, monthIndex0) {
  return {
    full: `${MONTH_NAMES[monthIndex0]} ${year}`,
    short: `${SHORT_MONTHS[monthIndex0]} ${year}`,
    shortMonth: SHORT_MONTHS[monthIndex0],
  };
}

/** Parses 'YYYY-MM-DD', 'DD Mon YYYY', and 'DD-MM-YYYY' safely without timezone day shift. */
export function parseDateToYmd(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';

  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const dmyTextMatch = value.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (dmyTextMatch) {
    const day = Number(dmyTextMatch[1]);
    const monthIdx = MONTH_INDEX_BY_NAME[dmyTextMatch[2].toLowerCase()];
    const year = Number(dmyTextMatch[3]);
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      return formatYmd(year, monthIdx, day);
    }
  }

  const dmyDashMatch = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyDashMatch) {
    return formatYmd(Number(dmyDashMatch[3]), Number(dmyDashMatch[2]) - 1, Number(dmyDashMatch[1]));
  }

  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return formatYmd(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return '';
}

export function expandDateRange(fromStr, toStr) {
  const startYmd = parseDateToYmd(fromStr);
  if (!startYmd) return [];
  const endYmd = parseDateToYmd(toStr) || startYmd;
  const [sy, sm, sd] = startYmd.split('-').map(Number);
  const [ey, em, ed] = endYmd.split('-').map(Number);
  let cur = Date.UTC(sy, sm - 1, sd);
  const end = Math.max(cur, Date.UTC(ey, em - 1, ed));

  const out = [];
  for (let count = 0; cur <= end && count < 90; count += 1) {
    const d = new Date(cur);
    out.push(formatYmd(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    cur += 24 * 60 * 60 * 1000;
  }
  return out;
}

export function getMonthGridMeta(year, monthIndex0) {
  const firstUtcDay = new Date(Date.UTC(year, monthIndex0, 1)).getUTCDay();
  const leadingEmpty = (firstUtcDay + 6) % 7; // Monday = 0 .. Sunday = 6
  const daysCount = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, monthIndex0, 0)).getUTCDate();
  const prevDays = Array.from({ length: leadingEmpty }, (_, i) => prevMonthDays - leadingEmpty + i + 1);
  const labels = getMonthLabel(year, monthIndex0);

  return {
    year,
    monthIndex0,
    monthKey: formatMonthKey(year, monthIndex0),
    label: labels.full,
    shortLabel: labels.short,
    leadingEmpty,
    daysCount,
    prevDays,
  };
}

function parseTimeMinutes(str) {
  const m = String(str || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const mer = m[3].toUpperCase();
  if (mer === 'AM' && hh === 12) hh = 0;
  if (mer === 'PM' && hh !== 12) hh += 12;
  return hh * 60 + mm;
}

function formatDurationMinutes(totalMins) {
  if (totalMins == null || totalMins <= 0) return '—';
  const hrs = Math.floor(totalMins / 60);
  const rem = totalMins % 60;
  return `${hrs}h ${String(rem).padStart(2, '0')}m`;
}

function getHolidayRank(holiday, cityNorm) {
  const holCity = String(holiday.city || '').trim().toLowerCase();
  const typeScore = holiday.type === 'Fixed' ? 2 : holiday.type === 'Optional' ? 1 : 0;
  if (cityNorm && holCity === cityNorm) return 20 + typeScore;
  if (holCity === 'all cities' || !holCity) return 10 + typeScore;
  if (!cityNorm) return 5 + typeScore;
  return -1;
}

function indexHolidaysByDate(holidays = [], cityScope = '') {
  const cityNorm = String(cityScope || '').trim().toLowerCase();
  const offDays = new Map();
  const professionalDays = new Map();
  const allByDate = new Map();

  for (const holiday of holidays) {
    const ymd = parseDateToYmd(holiday.date);
    if (!ymd) continue;

    if (!allByDate.has(ymd)) allByDate.set(ymd, []);
    allByDate.get(ymd).push(holiday);

    if (holiday.type === 'Professional') {
      if (!professionalDays.has(ymd)) professionalDays.set(ymd, []);
      professionalDays.get(ymd).push(holiday);
      continue;
    }

    const rank = getHolidayRank(holiday, cityNorm);
    if (rank < 0) continue;
    const prev = offDays.get(ymd);
    if (!prev || rank > prev.rank) {
      offDays.set(ymd, { holiday, rank });
    }
  }

  return { offDays, professionalDays, allByDate };
}

function indexLeavesByDate(leaveRequests = [], { currentEmployeeId = '', personaName = '', includeAllTeam = false } = {}) {
  const byDate = new Map();
  const empNameNorm = String(personaName || '').trim().toLowerCase();

  for (const req of leaveRequests) {
    if (['rejected', 'withdrawn'].includes(String(req.status || '').toLowerCase())) continue;
    if (!includeAllTeam && (currentEmployeeId || empNameNorm)) {
      const matchById = req.employeeId && currentEmployeeId && req.employeeId === currentEmployeeId;
      const matchByName = !req.employeeId && empNameNorm && String(req.employee || '').trim().toLowerCase() === empNameNorm;
      if (!matchById && !matchByName) continue;
    }

    const meta = classifyLeaveType(req.type);
    const statusText = req.status || 'Pending';
    const isApproved = String(statusText).toLowerCase().includes('approved');
    const entry = {
      ...req,
      meta,
      displayType: req.type || meta.label,
      isApproved,
      isPending: !isApproved,
    };

    for (const ymd of expandDateRange(req.from, req.to)) {
      if (!byDate.has(ymd)) byDate.set(ymd, []);
      byDate.get(ymd).push(entry);
    }
  }

  return byDate;
}

function indexRegularizationsByDate(regularizations = [], currentEmployeeId = '') {
  const byDate = new Map();
  for (const reg of regularizations) {
    if (currentEmployeeId && reg.employeeId && reg.employeeId !== currentEmployeeId) continue;
    for (const rawDate of reg.dates || []) {
      const ymd = parseDateToYmd(rawDate);
      if (!ymd) continue;
      const prev = byDate.get(ymd);
      if (!prev || reg.status === 'Approved') {
        byDate.set(ymd, reg);
      }
    }
  }
  return byDate;
}

function indexPunchesByDate(punchLogs = [], currentEmployeeId = '') {
  const byDate = new Map();
  for (const log of punchLogs) {
    if (currentEmployeeId && log.employeeId && log.employeeId !== currentEmployeeId) continue;
    const ymd = parseDateToYmd(log.punchDate);
    if (!ymd) continue;
    if (!byDate.has(ymd)) byDate.set(ymd, {});
    const bucket = byDate.get(ymd);
    if (log.action === 'Check-In' && !bucket.inTime) bucket.inTime = log.time;
    if (log.action === 'Check-Out') bucket.outTime = log.time;
    if (log.isProxy) {
      bucket.isProxy = true;
      if (log.proxyByName) bucket.proxyByName = log.proxyByName;
    }
  }
  return byDate;
}

/**
 * Builds calendar day tiles and attendance summary stats for any month,
 * overlaying live holidays, leave requests (4 leave types), regularizations, and punch logs.
 */
export function buildAttendanceMonth({
  monthKey = '2026-12',
  todayYmd = getTodayYmd(),
  holidays = [],
  cityScope = '',
  leaveRequests = [],
  currentEmployeeId = '',
  personaName = '',
  includeAllTeam = false,
  punchLogs = [],
  punchState = null,
  regularizations = [],
  octSeed = [],
} = {}) {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const meta = getMonthGridMeta(year, monthIndex0);
  const holidayIndex = indexHolidaysByDate(holidays, cityScope);
  const leaveIndex = indexLeavesByDate(leaveRequests, { currentEmployeeId, personaName, includeAllTeam });
  const regIndex = indexRegularizationsByDate(regularizations, currentEmployeeId);
  const punchIndex = indexPunchesByDate(punchLogs, currentEmployeeId);

  const octByDay = new Map((octSeed || []).map((item) => [item.day, item]));
  const isOct2026 = year === 2026 && monthIndex0 === 9;

  const days = [];
  for (let day = 1; day <= meta.daysCount; day += 1) {
    const ymd = formatYmd(year, monthIndex0, day);
    const utcDay = new Date(Date.UTC(year, monthIndex0, day)).getUTCDay();
    const isWeekend = utcDay === 0 || utcDay === 6;
    const isToday = ymd === todayYmd;
    const isFuture = ymd > todayYmd;

    let status = isWeekend ? 'weeklyOff' : isFuture ? 'upcoming' : 'present';
    let inTime = !isWeekend && !isFuture ? '09:15 AM' : '—';
    let outTime = !isWeekend && !isFuture ? '06:18 PM' : '—';
    let hours = !isWeekend && !isFuture ? '9h 03m' : '—';
    let note = isWeekend
      ? utcDay === 6
        ? 'Weekly Off (Saturday)'
        : 'Weekly Off (Sunday)'
      : isFuture
      ? 'Scheduled Working Day'
      : `${cityScope || 'Office'} · On Time`;

    if (isOct2026 && octByDay.has(day)) {
      const seeded = octByDay.get(day);
      // Let live leaveRequests drive leave tiles with exact leave type (CL/PL/SL/OTH).
      if (seeded.status !== 'leave') {
        status = seeded.status === 'weekoff' ? 'weeklyOff' : seeded.status;
        inTime = seeded.inTime;
        outTime = seeded.outTime;
        hours = seeded.hours;
        note = seeded.note;
      }
    }

    const reg = regIndex.get(ymd) || null;
    if (reg?.status === 'Approved') {
      status = 'present';
      inTime = '10:00 AM';
      outTime = '06:00 PM';
      hours = '8h 00m';
      note = `Regularized · ${reg.session || 'Full Day'}`;
    }

    const punch = punchIndex.get(ymd) || null;
    const liveTodayPunch =
      isToday && punchState?.checkInTime
        ? {
            inTime: punchState.checkInTime,
            outTime: punchState.checkOutTime || null,
            hours: punchState.totalHours || null,
          }
        : null;
    const activePunch = liveTodayPunch || punch;

    if (activePunch?.inTime) {
      inTime = activePunch.inTime;
      outTime = activePunch.outTime || 'Active';
      const inMins = parseTimeMinutes(inTime);
      const outMins = activePunch.outTime ? parseTimeMinutes(activePunch.outTime) : null;
      hours =
        outMins !== null && inMins !== null
          ? formatDurationMinutes(Math.max(0, outMins - inMins))
          : activePunch.hours || 'Live';
      status = inMins !== null && inMins >= 10 * 60 + 15 ? 'late' : 'present';
      const proxyLabel = activePunch.isProxy
        ? `Proxy${activePunch.proxyByName ? ` (${activePunch.proxyByName})` : ''} · `
        : '';
      note = activePunch.outTime
        ? `${proxyLabel}${cityScope || 'Office'} · ${inTime} → ${activePunch.outTime}`
        : `${proxyLabel}Checked in at ${inTime}`;
    } else if (isToday && !isWeekend) {
      inTime = '—';
      outTime = '—';
      hours = '—';
      note = 'Not Punched In Yet';
    }

    const offHolidayEntry = holidayIndex.offDays.get(ymd);
    const holiday = offHolidayEntry?.holiday || null;
    const professionalList = holidayIndex.professionalDays.get(ymd) || [];
    const regionalHolidays = holidayIndex.allByDate.get(ymd) || [];

    if (holiday) {
      const hasLiveWork = Boolean(activePunch?.inTime && holiday.type !== 'Fixed');
      if (!hasLiveWork) {
        status = 'holiday';
        if (!activePunch?.inTime) {
          inTime = '—';
          outTime = '—';
          hours = '—';
        }
        note = `${holiday.name} (${holiday.type} Holiday${holiday.city ? ` · ${holiday.city}` : ''})`;
      }
    }

    const dayLeaves = leaveIndex.get(ymd) || [];
    const sortedLeaves = [...dayLeaves].sort((a, b) => Number(b.isApproved) - Number(a.isApproved));
    const primaryLeave = sortedLeaves[0] || null;
    let leaveMeta = null;

    if (primaryLeave && (!holiday || holiday.type !== 'Fixed')) {
      leaveMeta = primaryLeave.meta;
      status = leaveMeta.key;
      inTime = '—';
      outTime = '—';
      hours = '—';
      const empPrefix = includeAllTeam && primaryLeave.employee ? `${primaryLeave.employee} · ` : '';
      note = `${empPrefix}${primaryLeave.displayType} (${primaryLeave.status})`;
    }

    days.push({
      day,
      ymd,
      isToday,
      isWeekend,
      isFuture,
      status,
      inTime,
      outTime,
      hours,
      note,
      holiday,
      professionalList,
      regionalHolidays,
      leaves: sortedLeaves,
      primaryLeave,
      leaveMeta,
      isPendingLeave: Boolean(primaryLeave && !primaryLeave.isApproved),
      regularization: reg,
    });
  }

  const stats = {
    workingDays: 0,
    present: 0,
    late: 0,
    absent: 0,
    weeklyOff: 0,
    holiday: 0,
    leave: 0,
    leaveByType: { CL: 0, PL: 0, SL: 0, OTH: 0 },
    avgHours: '9h 04m',
  };

  for (const d of days) {
    if (d.status === 'present') stats.present += 1;
    else if (d.status === 'late') stats.late += 1;
    else if (d.status === 'absent') stats.absent += 1;
    else if (d.status === 'weeklyOff') stats.weeklyOff += 1;
    else if (d.status === 'holiday') stats.holiday += 1;
    else if (d.status.startsWith('leave-') && d.leaveMeta) {
      stats.leave += 1;
      stats.leaveByType[d.leaveMeta.code] = (stats.leaveByType[d.leaveMeta.code] || 0) + 1;
    }

    if (!d.isWeekend && d.status !== 'holiday') {
      stats.workingDays += 1;
    }
  }

  return { meta, days, stats };
}
