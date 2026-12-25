import { httpError } from '../../utils/httpError.js';

export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved'];
const DAY = 24 * 60 * 60 * 1000;
const MAX_PER_DAY = 20;
const MAX_SCREENSHOT = 900000;
const SIGNATURES = { png: '89504e47', jpeg: 'ffd8ff', webp: '52494646' };

function cleanText(value, label, max, required = true) {
  if (value !== undefined && value !== null && typeof value !== 'string') throw httpError(400, `${label} must be text.`);
  const text = (value || '').trim();
  if (required && !text) throw httpError(400, `${label} is needed.`);
  if (text.length > max) throw httpError(400, `${label} can be at most ${max} characters.`);
  return text;
}

/** Only real PNG, JPEG or WebP pictures. SVG is refused because it can hold scripts. */
function cleanScreenshot(value) {
  if (value === undefined || value === null || value === '') return null;
  const match = typeof value === 'string' && value.length <= MAX_SCREENSHOT && /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || !Buffer.from(match[2].slice(0, 16), 'base64').toString('hex').startsWith(SIGNATURES[match[1]])) {
    throw httpError(400, 'The screenshot must be a PNG, JPG or WebP picture and not too large.');
  }
  return value;
}

const COLUMNS = `t.id, t.company_id, c.name AS company_name, t.employee_id, t.raised_by, t.raised_role, t.subject, t.message,
  t.status, t.reply, t.created_at, t.updated_at, CASE WHEN t.screenshot IS NULL THEN 0 ELSE 1 END AS has_screenshot`;
const FROM = 'FROM support_tickets t LEFT JOIN companies c ON c.id = t.company_id';

const mapTicket = (row) => ({
  id: Number(row.id),
  companyName: row.company_name || '',
  employeeId: row.employee_id,
  raisedBy: row.raised_by,
  raisedRole: row.raised_role,
  subject: row.subject,
  message: row.message,
  status: row.status,
  reply: row.reply,
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
  hasScreenshot: Boolean(Number(row.has_screenshot)),
});

/** Problems reported to the Super Admin. Other people see only the tickets they raised. */
export function createTicketsRepository(driver) {
  const isSuperAdmin = (user) => user.role === 'super_admin';

  async function listTickets(user) {
    const rows = isSuperAdmin(user)
      ? await driver.all(`SELECT ${COLUMNS} ${FROM} ORDER BY t.id DESC LIMIT 500`)
      : await driver.all(`SELECT ${COLUMNS} ${FROM} WHERE t.employee_id = $1 ORDER BY t.id DESC LIMIT 500`, [user.employeeId]);
    return rows.map(mapTicket);
  }

  async function getTicket(id) {
    const row = await driver.get(`SELECT ${COLUMNS} ${FROM} WHERE t.id = $1`, [id]);
    if (!row) throw httpError(404, 'Ticket not found.');
    return mapTicket(row);
  }

  async function raiseTicket(user, body) {
    if (isSuperAdmin(user)) throw httpError(403, 'Tickets are raised by employees, managers and HR Admin.');
    const subject = cleanText(body.subject, 'Subject', 120);
    const message = cleanText(body.message, 'Message', 3000);
    const screenshot = cleanScreenshot(body.screenshot);
    const now = Date.now();
    const recent = await driver.get('SELECT COUNT(*) AS count FROM support_tickets WHERE employee_id = $1 AND created_at > $2', [
      user.employeeId,
      now - DAY,
    ]);
    if (Number(recent.count) >= MAX_PER_DAY) throw httpError(429, `You can raise at most ${MAX_PER_DAY} tickets in one day.`);
    const row = await driver.get(
      `INSERT INTO support_tickets (company_id, employee_id, raised_by, raised_role, subject, message, screenshot, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [user.companyId || 'cmp-trusent', user.employeeId, user.name, user.role, subject, message, screenshot, now, now]
    );
    return getTicket(row.id);
  }

  async function getTicketScreenshot(user, id) {
    const row = await driver.get('SELECT employee_id, screenshot FROM support_tickets WHERE id = $1', [id]);
    if (!row?.screenshot || (!isSuperAdmin(user) && row.employee_id !== user.employeeId)) {
      throw httpError(404, 'Screenshot not found.');
    }
    return row.screenshot;
  }

  async function updateTicket(id, body) {
    if (!TICKET_STATUSES.includes(body.status)) throw httpError(400, 'Status is not valid.');
    const reply = cleanText(body.reply, 'Reply', 3000, false);
    const row = await driver.get('UPDATE support_tickets SET status = $1, reply = $2, updated_at = $3 WHERE id = $4 RETURNING id', [
      body.status,
      reply,
      Date.now(),
      id,
    ]);
    if (!row) throw httpError(404, 'Ticket not found.');
    return getTicket(id);
  }

  return { listTickets, raiseTicket, getTicketScreenshot, updateTicket };
}
