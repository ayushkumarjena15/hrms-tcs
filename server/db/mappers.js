import { placeName, UNKNOWN_PLACE } from '../utils/placeName.js';

export function parseJsonSafe(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

export function getTodayDateKey(offsetDays = 0) {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatTodayDisplay() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function computeNextPrefixedId(rows, prefix, minBase) {
  let maxNum = minBase;
  for (const row of rows) {
    const digits = String(row.id || '').replace(/\D+/g, '');
    const parsed = digits ? Number.parseInt(digits, 10) : 0;
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export function mapCompanyRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    legalName: row.legal_name,
    shortName: row.short_name,
    tagline: row.tagline || '',
    shift: row.shift || 'General Shift (10:00 AM – 06:00 PM)',
    website: row.website || '',
    officeAddress: row.office_address || '',
    location: row.location || '',
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
  };
}

export function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: row.company_id || null,
    employeeId: row.employee_id,
    email: row.email,
    name: row.name,
    role: row.role,
    designation: row.designation,
    department: row.department,
    isActive: Boolean(row.is_active),
    mustChangePassword: Boolean(row.must_change_password),
    tutorialDone: Boolean(row.tutorial_done),
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at || null,
  };
}

export function mapEmployeeRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    name: row.name,
    designation: row.designation,
    department: row.department,
    location: row.location,
    city: row.city || 'Gurugram',
    employmentType: row.employment_type || 'Full-Time Employee',
    reportingManagerId: row.reporting_manager_id || null,
    email: row.email,
    salaryMonthly: Number(row.salary_monthly || 0),
    joiningDate: row.joining_date || null,
    createdAt: row.created_at || null,
  };
}

function punchLocation(row) {
  // The first punches with a position were saved without a name.
  if (row.work_location === 'Device location') return placeName(row.latitude, row.longitude) || UNKNOWN_PLACE;
  return row.work_location || 'Gurugram Office';
}

export function mapPunchLogRow(row) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    action: row.action,
    time: row.event_time,
    location: punchLocation(row),
    punchDate: row.punch_date || null,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    accuracy: row.accuracy_m ?? null,
    isProxy: Boolean(row.is_proxy),
    proxyById: row.proxy_by_id || null,
    proxyByName: row.proxy_by_name || null,
    proxyNote: row.proxy_note || '',
  };
}

/** One short record per day, for the attendance calendar. */
export function mapAttendanceDays(rows) {
  const days = new Map();
  for (const row of rows) {
    if (!days.has(row.punch_date)) days.set(row.punch_date, { date: row.punch_date });
    const day = days.get(row.punch_date);
    if (row.action === 'Check-Out') {
      day.outTime = row.event_time;
      day.outPlace = punchLocation(row);
    } else if (!day.inTime) {
      day.inTime = row.event_time;
      day.inPlace = punchLocation(row);
    }
    if (row.is_proxy) {
      day.isProxy = true;
      day.proxyByName = row.proxy_by_name || '';
    }
  }
  return [...days.values()];
}

export function mapPunchStateRow(row, today = getTodayDateKey()) {
  if (!row) {
    return {
      isCheckedIn: false,
      checkInTime: null,
      checkOutTime: null,
      totalHours: '00h 00m',
      lastPunchOut: null,
      punchDate: today,
      hasPunchedInToday: false,
      hasPunchedOutToday: false,
      canPunchIn: true,
      canPunchOut: false,
      dailyLimitReached: false,
    };
  }

  const isToday = row.punch_date === today;
  if (!isToday) {
    const prevOut =
      row.last_punch_out ||
      (row.check_out_time ? `${row.check_out_time} (${row.punch_date || 'Previous'})` : null);
    return {
      isCheckedIn: false,
      checkInTime: null,
      checkOutTime: null,
      totalHours: '00h 00m',
      lastPunchOut: prevOut,
      punchDate: today,
      hasPunchedInToday: false,
      hasPunchedOutToday: false,
      canPunchIn: true,
      canPunchOut: false,
      dailyLimitReached: false,
    };
  }

  const hasPunchedInToday = Boolean(row.check_in_time);
  const hasPunchedOutToday = Boolean(row.check_out_time);
  const isCheckedIn = hasPunchedInToday && !hasPunchedOutToday && Boolean(row.is_checked_in);

  return {
    isCheckedIn,
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time,
    totalHours: row.total_hours || '00h 00m',
    lastPunchOut: row.last_punch_out,
    punchDate: row.punch_date,
    hasPunchedInToday,
    hasPunchedOutToday,
    canPunchIn: !hasPunchedInToday,
    canPunchOut: hasPunchedInToday && !hasPunchedOutToday,
    dailyLimitReached: hasPunchedInToday && hasPunchedOutToday,
  };
}

/** Who decided on a request, and when. Empty while it is pending. */
const decisionOf = (row) => ({
  decidedBy: row.decided_by || '',
  decidedRole: row.decided_role || '',
  decidedAt: row.decided_at || '',
});

export function mapRegularizationRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    employeeId: row.employee_id,
    mode: row.mode,
    modeLabel: row.mode_label,
    dates: parseJsonSafe(row.dates, []),
    summary: row.summary,
    session: row.session,
    reason: row.reason,
    status: row.status,
    inTime: row.in_time || '',
    outTime: row.out_time || '',
    punchedIn: row.punched_in || '',
    punchedOut: row.punched_out || '',
    ...decisionOf(row),
  };
}

export function mapLeaveBalanceRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    type: row.type,
    code: row.code,
    used: Number(row.used),
    total: Number(row.total),
    carryForward: Number(row.carry_forward || 0),
    lapsed: Number(row.lapsed || 0),
    color: row.color,
  };
}

export function mapLeaveRuleRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    code: row.code,
    leaveType: row.leave_type,
    accrualFrequency: row.accrual_frequency,
    annualQuota: Number(row.annual_quota),
    accrualBasis: row.accrual_basis,
    sickLeaveRule: row.sick_leave_rule,
    maxAccumulation: Number(row.max_accumulation),
    autoLapse: Boolean(row.auto_lapse),
    carryForwardLimit: Number(row.carry_forward_limit),
    encashmentLimit: Number(row.encashment_limit),
    labourCategory: row.labour_category,
    employmentType: row.employment_type,
    hierarchyTier: row.hierarchy_tier,
    govtClause: row.govt_clause,
    stateName: row.state_name,
  };
}

export function mapHolidayRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    name: row.name,
    date: row.holiday_date,
    month: row.month_label,
    city: row.city || 'All Cities',
    type: row.holiday_type || 'Fixed',
    govtClause: row.govt_clause || 'Central / State',
    icon: row.icon_key || 'national',
  };
}

export function mapLeaveRequestRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    employeeId: row.employee_id || null,
    employee: row.employee,
    type: row.type,
    from: row.from_date,
    to: row.to_date,
    days: Number(row.days),
    reason: row.reason,
    approverChain: row.approver_chain || 'Reporting Manager → HR Admin',
    isProxy: Boolean(row.is_proxy),
    status: row.status,
    ...decisionOf(row),
    editedBy: row.edited_by || '',
    editedAt: row.edited_at || '',
    appliedOn: row.applied_on,
  };
}

export function mapHrRequestRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    employeeId: row.employee_id || null,
    category: row.category,
    subject: row.subject,
    details: row.details || '',
    priority: row.priority,
    status: row.status,
    ...decisionOf(row),
    createdAt: row.created_at_label,
  };
}

export function mapReimbursementRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    employeeId: row.employee_id || null,
    title: row.title,
    category: row.category,
    purpose: row.purpose || '',
    travelCity: row.travel_city || '',
    travelDates: row.travel_dates || '',
    amount: Number(row.amount),
    date: row.expense_date,
    status: row.status,
    ...decisionOf(row),
  };
}

export function mapOnboardingRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    employeeName: row.employee_name,
    email: row.email,
    designation: row.designation,
    department: row.department,
    city: row.city,
    joiningDate: row.joining_date,
    mailDraftSent: Boolean(row.mail_draft_sent),
    mailSubject: row.mail_subject || '',
    mailBody: row.mail_body || '',
    documentsUploaded: Boolean(row.documents_uploaded),
    digitalSigned: Boolean(row.digital_signed),
    declarationAccepted: Boolean(row.declaration_accepted),
    nominationStatus: row.nomination_status,
    insuranceStatus: row.insurance_status,
    uanNumber: row.uan_number || '',
    pfNumber: row.pf_number || '',
    status: row.status,
  };
}

export function mapOffboardingRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    resignationDate: row.resignation_date,
    lastWorkingDay: row.last_working_day,
    noticeDays: Number(row.notice_days || 60),
    reason: row.reason,
    handoverNotes: row.handover_notes || '',
    approvals: parseJsonSafe(row.approvals, []),
    checklist: parseJsonSafe(row.checklist, []),
    status: row.status,
  };
}

export function mapAnnouncementRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    title: row.title,
    tag: row.tag,
    body: row.body,
    imageUrl: row.image_url || '',
    date: row.notice_date,
  };
}

export function mapPolicyRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    title: row.title,
    category: row.category,
    iconKey: row.icon_key,
    isNew: Boolean(row.is_new),
    updated: row.updated_label,
    summary: row.summary,
    pdfName: row.pdf_name || '',
    points: parseJsonSafe(row.points, []),
    acknowledgedBy: parseJsonSafe(row.acknowledged_by, []),
  };
}

export function mapNotificationRow(row) {
  return {
    id: row.id,
    companyId: row.company_id || 'cmp-trusent',
    title: row.title,
    time: row.time_label,
    unread: Boolean(row.unread),
  };
}
