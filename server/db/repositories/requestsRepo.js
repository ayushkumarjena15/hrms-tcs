import {
  computeNextPrefixedId,
  formatTodayDisplay,
  mapHrRequestRow,
  mapLeaveBalanceRow,
  mapLeaveRequestRow,
  mapLeaveRuleRow,
  mapOffboardingRow,
  mapReimbursementRow,
} from '../mappers.js';
import { httpError } from '../../utils/httpError.js';

function resolveApproverChain(type) {
  const lower = String(type || '').toLowerCase();
  if (lower.includes('paternity') || lower.includes('other')) {
    return 'Reporting Manager → HR Admin';
  }
  return 'Reporting Manager';
}

/** Exit approval: the reporting manager, then HR Admin. HR Admin does both when the person has no reporting manager who can sign in. */
export async function exitApprovalSteps(runner, employeeId) {
  const manager = await runner.get(
    `SELECT u.id FROM employees e JOIN users u ON u.employee_id = e.reporting_manager_id
     WHERE e.id = $1 AND u.role = 'manager' AND u.is_active = $2`,
    [employeeId, true]
  );
  return [
    manager
      ? { level: 1, roleKey: 'manager', title: 'Level 1 · Reporting Manager', approver: 'Reporting Manager', status: 'Pending', note: '' }
      : { level: 1, roleKey: 'hr_admin', title: 'Level 1 · HR Admin (for Reporting Manager)', approver: 'HR Admin', status: 'Pending', note: '' },
    { level: 2, roleKey: 'hr_admin', title: 'Level 2 · HR Admin (Assets, Exit Interview & F&F)', approver: 'HR Admin', status: 'Pending', note: '' },
  ];
}

/** After a new reporting manager, or none, exits still waiting for the first approval move to the right person. */
export async function refreshExitSteps(runner, employeeId) {
  const open = await runner.all("SELECT * FROM offboarding_requests WHERE employee_id = $1 AND status LIKE 'Pending%'", [employeeId]);
  for (const request of open.map(mapOffboardingRow)) {
    if (request.approvals[0]?.status !== 'Pending') continue;
    const [first] = await exitApprovalSteps(runner, employeeId);
    const approvals = [first, ...request.approvals.slice(1)];
    await runner.run('UPDATE offboarding_requests SET approvals = $1, status = $2 WHERE id = $3', [
      JSON.stringify(approvals),
      exitStatus(approvals),
      request.id,
    ]);
  }
}

export function exitStatus(approvals) {
  const rejected = approvals.find((step) => step.status === 'Rejected');
  if (rejected) return `Rejected at L${rejected.level}`;
  const next = approvals.find((step) => step.status === 'Pending');
  return next ? `Pending L${next.level} ${next.title.split('·')[1]?.trim() || ''}`.trim() : 'Approved for Relieving';
}

async function adjustBalanceUsed(runner, leaveType, deltaDays, companyId = 'cmp-trusent') {
  const normalized = String(leaveType || '').toLowerCase();
  const rows = await runner.all('SELECT * FROM leave_balances WHERE company_id = $1', [companyId]);
  const match = rows.find(
    (b) =>
      normalized.includes(b.type.toLowerCase()) ||
      normalized.includes(b.code.toLowerCase()) ||
      (b.code === 'OTH' && normalized.includes('other')) ||
      (b.code === 'PL' && normalized.includes('paternity')) ||
      (b.code === 'SL' && normalized.includes('sick')) ||
      (b.code === 'CL' && normalized.includes('casual'))
  );
  if (!match) return null;

  const nextUsed = Math.max(0, Number(match.used) + Number(deltaDays || 0));
  await runner.run('UPDATE leave_balances SET used = $1 WHERE id = $2', [nextUsed, match.id]);
  const updated = await runner.get('SELECT * FROM leave_balances WHERE id = $1', [match.id]);
  return updated ? mapLeaveBalanceRow(updated) : null;
}

/** Saves a decision. Returns nothing when the request is no longer pending, so two people cannot both decide. */
export const saveDecision = (runner, table, id, status, person) =>
  runner.get(
    `UPDATE ${table} SET status = $1, decided_by = $2, decided_role = $3, decided_at = $4 WHERE id = $5 AND status = 'Pending' RETURNING id`,
    [status, person.name, person.role, new Date().toISOString(), id]
  );

export function alreadyDecided(row) {
  if (!row) return httpError(404, 'Request not found.');
  if (row.status === 'Withdrawn') return httpError(409, 'The employee has withdrawn this request.');
  return httpError(409, `This request was already ${row.status.toLowerCase()}${row.decided_by ? ` by ${row.decided_by}` : ''}.`);
}

export function createRequestsRepository(driver) {
  async function applyLeave({ companyId = 'cmp-trusent', employeeId, employee, type, from, to, days, reason }) {
    const existing = await driver.all('SELECT id FROM leave_requests');
    const id = computeNextPrefixedId(existing, 'LR-', 1042);
    const chain = resolveApproverChain(type);

    await driver.run(
      `INSERT INTO leave_requests (id, company_id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [id, companyId, employee, type, from, to, days, reason, chain, false, 'Pending', formatTodayDisplay(), employeeId]
    );

    const row = await driver.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
    return mapLeaveRequestRow(row);
  }

  async function applyProxyLeave({ companyId = 'cmp-trusent', admin, employeeId, type, from, to, days, reason }) {
    const person = await driver.get('SELECT name FROM employees WHERE id = $1 AND company_id = $2', [employeeId, companyId]);
    if (!person) throw httpError(404, 'Employee not found in this company.');
    const existing = await driver.all('SELECT id FROM leave_requests');
    const id = computeNextPrefixedId(existing, 'LR-', 1042);
    const chain = `Proxy Year-End Leave by ${admin.name}`;

    const result = await driver.tx(async (runner) => {
      await runner.run(
        `INSERT INTO leave_requests (id, company_id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on, employee_id, decided_by, decided_role, decided_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
        [id, companyId, person.name, type || 'Casual Leave', from, to, days, reason, chain, true, 'Approved (Proxy)', formatTodayDisplay(), employeeId, admin.name, admin.role, new Date().toISOString()]
      );
      const updatedBalance = await adjustBalanceUsed(runner, type || 'Casual Leave', Number(days || 1), companyId);
      const row = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      return {
        leaveRequest: mapLeaveRequestRow(row),
        updatedBalance,
      };
    });

    return result;
  }

  async function updateLeaveStatus(id, status, person) {
    return driver.tx(async (runner) => {
      const prev = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      if (!prev) {
        const err = new Error('Leave request not found.');
        err.status = 404;
        throw err;
      }

      // The employee may withdraw, or somebody else may decide, at the same moment.
      const saved = await saveDecision(runner, 'leave_requests', id, status, person);
      const next = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      if (!saved) throw alreadyDecided(next);
      let updatedBalance = null;
      if (status === 'Approved') {
        updatedBalance = await adjustBalanceUsed(runner, next.type, Number(next.days || 1), next.company_id || 'cmp-trusent');
      }
      return {
        leaveRequest: mapLeaveRequestRow(next),
        updatedBalance,
      };
    });
  }

  /** Changes a waiting or approved request. The leave counted as taken follows when it was already approved. */
  async function editLeave(id, { type, from, to, days, reason }, person) {
    return driver.tx(async (runner) => {
      const prev = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      const approved = prev?.status.startsWith('Approved');
      if (!approved && prev?.status !== 'Pending') throw alreadyDecided(prev);
      const saved = await runner.get(
        `UPDATE leave_requests SET type = $1, from_date = $2, to_date = $3, days = $4, reason = $5, approver_chain = $6, edited_by = $7, edited_at = $8
         WHERE id = $9 AND status = $10 AND type = $11 AND days = $12 RETURNING *`,
        [
          type, from, to, days, reason,
          approved ? prev.approver_chain : resolveApproverChain(type),
          person.name, new Date().toISOString(),
          id, prev.status, prev.type, prev.days,
        ]
      );
      // Somebody else may decide, withdraw or edit at the same moment.
      if (!saved) throw httpError(409, 'This request was changed a moment ago. Please refresh the page and try again.');
      const updatedBalances = approved
        ? [
            await adjustBalanceUsed(runner, prev.type, -Number(prev.days), prev.company_id),
            await adjustBalanceUsed(runner, type, days, prev.company_id),
          ].filter(Boolean)
        : [];
      return { leaveRequest: mapLeaveRequestRow(saved), updatedBalances };
    });
  }

  /** People take back their own leave request while nobody has decided on it. The record is kept. */
  async function withdrawLeave(id, employeeId) {
    const own = await driver.get('SELECT id FROM leave_requests WHERE id = $1 AND employee_id = $2', [id, employeeId]);
    if (!own) throw httpError(404, 'This leave request was not found among your own requests.');
    await driver.run("UPDATE leave_requests SET status = 'Withdrawn' WHERE id = $1 AND status = 'Pending'", [id]);
    const row = await driver.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
    if (row?.status !== 'Withdrawn') {
      throw httpError(409, 'This request has already been decided, so it cannot be withdrawn. Please contact HR Admin.');
    }
    return mapLeaveRequestRow(row);
  }

  async function createLeaveRule(rule, companyId = 'cmp-trusent') {
    const id = rule.id || `rule-${Date.now()}`;
    await driver.run(
      `INSERT INTO leave_rules (
         id, company_id, code, leave_type, accrual_frequency, annual_quota, accrual_basis,
         sick_leave_rule, max_accumulation, auto_lapse, carry_forward_limit,
         encashment_limit, labour_category, employment_type, hierarchy_tier, govt_clause, state_name
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
      [
        id,
        companyId,
        rule.code || 'EL',
        rule.leaveType,
        rule.accrualFrequency || 'Monthly',
        Number(rule.annualQuota || 12),
        rule.accrualBasis || 'Pro-rata from Date of Joining',
        rule.sickLeaveRule || 'Self-certified up to 2 days',
        Number(rule.maxAccumulation || 30),
        rule.autoLapse !== undefined ? Boolean(rule.autoLapse) : true,
        Number(rule.carryForwardLimit ?? 15),
        Number(rule.encashmentLimit ?? 15),
        rule.labourCategory || 'Employee',
        rule.employmentType || 'Full-Time Employee',
        rule.hierarchyTier || 'All Staff',
        rule.govtClause || 'State Government',
        rule.stateName || 'Haryana',
      ]
    );
    const row = await driver.get('SELECT * FROM leave_rules WHERE id = $1', [id]);
    return mapLeaveRuleRow(row);
  }

  async function updateLeaveRule(id, patch) {
    const existing = await driver.get('SELECT * FROM leave_rules WHERE id = $1', [id]);
    if (!existing) {
      const err = new Error('Leave rule not found.');
      err.status = 404;
      throw err;
    }
    const merged = { ...mapLeaveRuleRow(existing), ...patch };
    await driver.run(
      `UPDATE leave_rules SET
         code = $1, leave_type = $2, accrual_frequency = $3, annual_quota = $4, accrual_basis = $5,
         sick_leave_rule = $6, max_accumulation = $7, auto_lapse = $8, carry_forward_limit = $9,
         encashment_limit = $10, labour_category = $11, employment_type = $12, hierarchy_tier = $13,
         govt_clause = $14, state_name = $15
       WHERE id = $16`,
      [
        merged.code,
        merged.leaveType,
        merged.accrualFrequency,
        Number(merged.annualQuota),
        merged.accrualBasis,
        merged.sickLeaveRule,
        Number(merged.maxAccumulation),
        Boolean(merged.autoLapse),
        Number(merged.carryForwardLimit),
        Number(merged.encashmentLimit),
        merged.labourCategory,
        merged.employmentType,
        merged.hierarchyTier,
        merged.govtClause,
        merged.stateName,
        id,
      ]
    );
    const row = await driver.get('SELECT * FROM leave_rules WHERE id = $1', [id]);
    return mapLeaveRuleRow(row);
  }

  async function deleteLeaveRule(id) {
    await driver.run('DELETE FROM leave_rules WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function deleteLeaveRequest(id) {
    await driver.run('DELETE FROM leave_requests WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function runAutoLapse(balanceId, maxAccumulation = 30) {
    const row = await driver.get('SELECT * FROM leave_balances WHERE id = $1', [balanceId]);
    if (!row) {
      const err = new Error('Leave balance record not found.');
      err.status = 404;
      throw err;
    }
    const availableWithCf = Number(row.total) + Number(row.carry_forward) - Number(row.used);
    const excess = Math.max(0, availableWithCf - Number(maxAccumulation));
    const nextLapsed = Number(row.lapsed || 0) + excess;
    const nextCf = Math.max(0, Number(row.carry_forward) - excess);

    await driver.run(
      'UPDATE leave_balances SET carry_forward = $1, lapsed = $2 WHERE id = $3',
      [nextCf, nextLapsed, balanceId]
    );
    const updated = await driver.get('SELECT * FROM leave_balances WHERE id = $1', [balanceId]);
    return mapLeaveBalanceRow(updated);
  }

  async function raiseHrRequest({ companyId = 'cmp-trusent', employeeId, category, subject, details, priority, sentTo }) {
    const existing = await driver.all('SELECT id FROM hr_requests');
    const id = computeNextPrefixedId(existing, 'REQ-', 408);
    await driver.run(
      `INSERT INTO hr_requests (id, company_id, category, subject, details, priority, status, created_at_label, employee_id, sent_to)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, companyId, category, subject, details || '', priority || 'Normal', 'Awaiting Approval', formatTodayDisplay(), employeeId, sentTo]
    );
    const row = await driver.get('SELECT * FROM hr_requests WHERE id = $1', [id]);
    return mapHrRequestRow(row);
  }

  async function resolveHrRequest(id, person) {
    await driver.run(
      "UPDATE hr_requests SET status = 'Resolved', decided_by = $1, decided_role = $2, decided_at = $3 WHERE id = $4 AND status <> 'Resolved'",
      [person.name, person.role, new Date().toISOString(), id]
    );
    const row = await driver.get('SELECT * FROM hr_requests WHERE id = $1', [id]);
    return row ? mapHrRequestRow(row) : null;
  }

  async function addReimbursement({ companyId = 'cmp-trusent', employeeId, title, category, purpose, travelCity, travelDates, amount, date }) {
    const existing = await driver.all('SELECT id FROM reimbursements');
    const id = computeNextPrefixedId(existing, 'RMB-', 214);
    await driver.run(
      `INSERT INTO reimbursements (id, company_id, title, category, purpose, travel_city, travel_dates, amount, expense_date, status, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        companyId,
        title,
        category || 'Travel Request',
        purpose || '',
        travelCity || '',
        travelDates || '',
        Number(amount || 0),
        date || formatTodayDisplay(),
        'Pending',
        employeeId,
      ]
    );
    const row = await driver.get('SELECT * FROM reimbursements WHERE id = $1', [id]);
    return mapReimbursementRow(row);
  }

  async function updateReimbursementStatus(id, status, person) {
    const saved = await saveDecision(driver, 'reimbursements', id, status, person);
    const row = await driver.get('SELECT * FROM reimbursements WHERE id = $1', [id]);
    if (!saved) throw alreadyDecided(row);
    return mapReimbursementRow(row);
  }

  async function createOffboardingRequest({ companyId = 'cmp-trusent', employeeId, employeeName, resignationDate, lastWorkingDay, noticeDays, reason, handoverNotes }) {
    const existing = await driver.all('SELECT id FROM offboarding_requests');
    const id = computeNextPrefixedId(existing, 'RES-', 201);

    const approvals = await exitApprovalSteps(driver, employeeId);
    const checklist = [
      { id: 'chk-1', label: 'Knowledge Transfer & Handover Doc Submitted', done: Boolean(handoverNotes) },
      { id: 'chk-2', label: 'Company Laptop, Charger & RFID Card Returned', done: false },
      { id: 'chk-3', label: 'Full & Final Settlement / Leave Encashment Verified', done: false },
      { id: 'chk-4', label: 'Exit Interview Completed', done: false },
    ];

    await driver.run(
      `INSERT INTO offboarding_requests (
         id, company_id, employee_id, employee_name, resignation_date, last_working_day, notice_days,
         reason, handover_notes, approvals, checklist, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        id,
        companyId,
        employeeId,
        employeeName,
        resignationDate || formatTodayDisplay(),
        lastWorkingDay,
        Number(noticeDays || 60),
        reason,
        handoverNotes || '',
        JSON.stringify(approvals),
        JSON.stringify(checklist),
        exitStatus(approvals),
      ]
    );
    const row = await driver.get('SELECT * FROM offboarding_requests WHERE id = $1', [id]);
    return mapOffboardingRow(row);
  }

  async function processOffboardingApproval(id, { level, decision, approverName, note, actorRole }) {
    const row = await driver.get('SELECT * FROM offboarding_requests WHERE id = $1', [id]);
    if (!row) {
      const err = new Error('Offboarding request not found.');
      err.status = 404;
      throw err;
    }
    const item = mapOffboardingRow(row);
    const targetLevel = Number(level);
    const targetStep = item.approvals.find((a) => a.level === targetLevel);
    if (!targetStep) {
      const err = new Error('Invalid approval level.');
      err.status = 400;
      throw err;
    }

    if (actorRole !== targetStep.roleKey) {
      const err = new Error(`Only ${targetStep.title} can action this level.`);
      err.status = 403;
      throw err;
    }

    if (targetStep.status !== 'Pending') throw httpError(409, `This step was already ${targetStep.status.toLowerCase()} by ${targetStep.approver}.`);

    const updatedApprovals = item.approvals.map((step) =>
      step.level === targetLevel
        ? {
            ...step,
            status: decision,
            approver: approverName || step.approver,
            decidedAt: new Date().toISOString(),
            note: note || step.note,
          }
        : step
    );

    const overallStatus = exitStatus(updatedApprovals);

    await driver.run(
      `UPDATE offboarding_requests SET approvals = $1, status = $2 WHERE id = $3`,
      [JSON.stringify(updatedApprovals), overallStatus, id]
    );
    const updated = await driver.get('SELECT * FROM offboarding_requests WHERE id = $1', [id]);
    return mapOffboardingRow(updated);
  }

  async function toggleOffboardingChecklist(id, itemId) {
    const row = await driver.get('SELECT * FROM offboarding_requests WHERE id = $1', [id]);
    if (!row) {
      const err = new Error('Offboarding request not found.');
      err.status = 404;
      throw err;
    }
    const item = mapOffboardingRow(row);
    const checklist = item.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c));
    await driver.run('UPDATE offboarding_requests SET checklist = $1 WHERE id = $2', [JSON.stringify(checklist), id]);
    const updated = await driver.get('SELECT * FROM offboarding_requests WHERE id = $1', [id]);
    return mapOffboardingRow(updated);
  }

  return {
    applyLeave,
    applyProxyLeave,
    updateLeaveStatus,
    editLeave,
    withdrawLeave,
    deleteLeaveRequest,
    createLeaveRule,
    updateLeaveRule,
    deleteLeaveRule,
    runAutoLapse,
    raiseHrRequest,
    resolveHrRequest,
    addReimbursement,
    updateReimbursementStatus,
    createOffboardingRequest,
    processOffboardingApproval,
    toggleOffboardingChecklist,
  };
}
