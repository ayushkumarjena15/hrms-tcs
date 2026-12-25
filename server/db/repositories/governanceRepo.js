import {
  formatTodayDisplay,
  mapAnnouncementRow,
  mapHolidayRow,
  mapNotificationRow,
  mapPolicyRow,
  parseJsonSafe,
} from '../mappers.js';
import { DEFAULT_ATTENDANCE_CONFIG } from './portalRepo.js';

export function applyAttendanceRuleCommand(currentConfig, commandText) {
  const cmd = String(commandText || '').trim();
  const lower = cmd.toLowerCase();
  const next = {
    ...DEFAULT_ATTENDANCE_CONFIG,
    ...currentConfig,
    commandHistory: [...(currentConfig?.commandHistory || [])],
  };

  if (!cmd) return next;

  if (lower.includes('disable') || lower.includes('off') || lower.includes('turn off')) {
    next.regularizationEnabled = false;
    next.policyNote = 'Attendance regularization is DISABLED for this company configuration.';
  } else if (lower.includes('enable') || lower.includes('turn on') || lower.includes('activate')) {
    next.regularizationEnabled = true;
    next.policyNote = 'Attendance regularization ENABLED by HR administrator.';
  }

  if (lower.includes('disable single')) next.allowSingle = false;
  if (lower.includes('enable single')) next.allowSingle = true;
  if (lower.includes('disable multiple')) next.allowMultiple = false;
  if (lower.includes('enable multiple')) next.allowMultiple = true;
  if (lower.includes('disable interval')) next.allowInterval = false;
  if (lower.includes('enable interval')) next.allowInterval = true;

  const hoursMatch = lower.match(/(\d+)\s*(h|hr|hrs|hour|hours)/);
  if (hoursMatch) {
    next.maxWindowHours = Number(hoursMatch[1]);
  }
  const daysMatch = lower.match(/(\d+)\s*(d|day|days)/);
  if (daysMatch) {
    next.maxWindowHours = Number(daysMatch[1]) * 24;
  }

  if (lower.includes('auto approve') || lower.includes('no manager approval')) {
    next.requireManagerApproval = false;
  } else if (lower.includes('require approval') || lower.includes('manager approval')) {
    next.requireManagerApproval = true;
  }

  next.commandHistory = [`[${formatTodayDisplay()}] ${cmd}`, ...next.commandHistory].slice(0, 8);
  return next;
}

export function createGovernanceRepository(driver) {
  async function addAnnouncement({ companyId = 'cmp-trusent', title, tag, body, imageUrl = '' }) {
    const id = `ann-${Date.now()}`;
    await driver.run(
      `INSERT INTO announcements (id, company_id, title, tag, body, image_url, notice_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, companyId, title, tag || 'Notice', body, imageUrl || '', formatTodayDisplay()]
    );
    const row = await driver.get('SELECT * FROM announcements WHERE id = $1', [id]);
    return mapAnnouncementRow(row);
  }

  async function deleteAnnouncement(id) {
    await driver.run('DELETE FROM announcements WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function addHoliday({ companyId = 'cmp-trusent', name, date, month, city, type, govtClause, icon }) {
    const id = `h-${Date.now()}`;
    await driver.run(
      `INSERT INTO holidays (id, company_id, name, holiday_date, month_label, city, holiday_type, govt_clause, icon_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        companyId,
        name,
        date,
        month || 'December',
        city || 'All Cities',
        type || 'Fixed',
        govtClause || 'State Government',
        icon || 'national',
      ]
    );
    const row = await driver.get('SELECT * FROM holidays WHERE id = $1', [id]);
    return mapHolidayRow(row);
  }

  async function deleteHoliday(id) {
    await driver.run('DELETE FROM holidays WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function addPolicy({ companyId = 'cmp-trusent', title, category, iconKey, isNew, summary, pdfName, points }) {
    const id = `pol-${Date.now()}`;
    await driver.run(
      `INSERT INTO policies (id, company_id, title, category, icon_key, is_new, updated_label, summary, pdf_name, points, acknowledged_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        companyId,
        title,
        category || 'Conduct',
        iconKey || 'conduct',
        isNew !== undefined ? Boolean(isNew) : true,
        formatTodayDisplay(),
        summary,
        pdfName || '',
        JSON.stringify(Array.isArray(points) ? points : []),
        JSON.stringify([]),
      ]
    );
    const row = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
    return mapPolicyRow(row);
  }

  async function updatePolicy(id, patch) {
    const existing = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
    if (!existing) {
      const err = new Error('Policy not found.');
      err.status = 404;
      throw err;
    }
    const cur = mapPolicyRow(existing);
    const merged = { ...cur, ...patch };
    await driver.run(
      `UPDATE policies SET
         title = $1, category = $2, icon_key = $3, is_new = $4, updated_label = $5,
         summary = $6, pdf_name = $7, points = $8
       WHERE id = $9`,
      [
        merged.title,
        merged.category,
        merged.iconKey,
        Boolean(merged.isNew),
        patch.updated || formatTodayDisplay(),
        merged.summary,
        merged.pdfName || '',
        JSON.stringify(Array.isArray(merged.points) ? merged.points : []),
        id,
      ]
    );
    const updated = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
    return mapPolicyRow(updated);
  }

  async function uploadPolicyPdf(id, pdfName) {
    await driver.run('UPDATE policies SET pdf_name = $1, updated_label = $2 WHERE id = $3', [
      pdfName,
      formatTodayDisplay(),
      id,
    ]);
    const updated = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
    return updated ? mapPolicyRow(updated) : null;
  }

  async function acknowledgePolicy(id, employeeId) {
    const row = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
    if (!row) {
      const err = new Error('Policy not found.');
      err.status = 404;
      throw err;
    }
    const acks = parseJsonSafe(row.acknowledged_by, []);
    if (!acks.includes(employeeId)) {
      acks.push(employeeId);
      await driver.run('UPDATE policies SET acknowledged_by = $1 WHERE id = $2', [JSON.stringify(acks), id]);
    }
    const updated = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
    return mapPolicyRow(updated);
  }

  async function deletePolicy(id) {
    await driver.run('DELETE FROM policies WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function markAllNotificationsRead(companyId = 'cmp-trusent') {
    await driver.run('UPDATE notifications SET unread = $1 WHERE company_id = $2', [false, companyId]);
    const rows = await driver.all('SELECT * FROM notifications WHERE company_id = $1 ORDER BY created_at DESC, id ASC', [
      companyId,
    ]);
    return rows.map(mapNotificationRow);
  }

  async function getSetting(key, companyId = 'cmp-trusent') {
    const scopedKey = `${companyId}:${key}`;
    let row = await driver.get('SELECT value FROM app_settings WHERE key = $1', [scopedKey]);
    if (!row && companyId === 'cmp-trusent') {
      row = await driver.get('SELECT value FROM app_settings WHERE key = $1', [key]);
    }
    return row ? parseJsonSafe(row.value, {}) : null;
  }

  async function saveSetting(key, value, companyId = 'cmp-trusent') {
    const scopedKey = `${companyId}:${key}`;
    await driver.run(
      `INSERT INTO app_settings (key, company_id, value, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (key) DO UPDATE SET company_id = EXCLUDED.company_id, value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
      [scopedKey, companyId, JSON.stringify(value || {})]
    );
    return value;
  }

  return {
    addAnnouncement,
    deleteAnnouncement,
    addHoliday,
    deleteHoliday,
    addPolicy,
    updatePolicy,
    uploadPolicyPdf,
    acknowledgePolicy,
    deletePolicy,
    markAllNotificationsRead,
    getSetting,
    saveSetting,
  };
}
