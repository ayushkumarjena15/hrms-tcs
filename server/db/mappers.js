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

export function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    employeeId: row.employee_id,
    email: row.email,
    name: row.name,
    role: row.role,
    designation: row.designation,
    department: row.department,
    isActive: Boolean(row.is_active),
    lastLoginAt: row.last_login_at || null,
  };
}

export function mapEmployeeRow(row) {
  return {
    id: row.id,
    name: row.name,
    designation: row.designation,
    department: row.department,
    location: row.location,
    email: row.email,
    status: row.status,
    checkIn: row.check_in,
    salaryMonthly: Number(row.salary_monthly || 0),
  };
}

export function mapPunchStateRow(row) {
  if (!row) return null;
  return {
    isCheckedIn: Boolean(row.is_checked_in),
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time,
    totalHours: row.total_hours,
    lastPunchOut: row.last_punch_out,
  };
}

export function mapRegularizationRow(row) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    mode: row.mode,
    modeLabel: row.mode_label,
    dates: parseJsonSafe(row.dates, []),
    summary: row.summary,
    session: row.session,
    reason: row.reason,
    status: row.status,
  };
}

export function mapLeaveBalanceRow(row) {
  return {
    id: row.id,
    type: row.type,
    code: row.code,
    used: Number(row.used),
    total: Number(row.total),
    color: row.color,
  };
}

export function mapLeaveRequestRow(row) {
  return {
    id: row.id,
    employee: row.employee,
    type: row.type,
    from: row.from_date,
    to: row.to_date,
    days: Number(row.days),
    reason: row.reason,
    status: row.status,
    appliedOn: row.applied_on,
  };
}

export function mapHrRequestRow(row) {
  return {
    id: row.id,
    category: row.category,
    subject: row.subject,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at_label,
  };
}

export function mapReimbursementRow(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    amount: Number(row.amount),
    date: row.expense_date,
    status: row.status,
  };
}

export function mapAnnouncementRow(row) {
  return {
    id: row.id,
    title: row.title,
    tag: row.tag,
    body: row.body,
    date: row.notice_date,
  };
}

export function mapPolicyRow(row) {
  return {
    id: row.id,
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
    title: row.title,
    time: row.time_label,
    unread: Boolean(row.unread),
  };
}
