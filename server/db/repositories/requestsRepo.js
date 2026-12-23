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

function resolveApproverChain(type) {
  if (type === 'Earned Leave' || type === 'Paternity / Special Leave') {
    return 'Arvind Mohanty (Manager) → Neha Tiwari (HR Admin)';
  }
  return 'Arvind Mohanty (Manager)';
}

async function adjustBalanceUsed(runner, leaveType, deltaDays) {
  const normalized = String(leaveType || '').toLowerCase();
  const rows = await runner.all('SELECT * FROM leave_balances');
  const match = rows.find(
    (b) =>
      normalized.includes(b.type.toLowerCase()) ||
      normalized.includes(b.code.toLowerCase())
  );
  if (!match) return null;

  const nextUsed = Math.max(0, Number(match.used) + Number(deltaDays || 0));
  await runner.run('UPDATE leave_balances SET used = $1 WHERE id = $2', [nextUsed, match.id]);
  const updated = await runner.get('SELECT * FROM leave_balances WHERE id = $1', [match.id]);
  return updated ? mapLeaveBalanceRow(updated) : null;
}

export function createRequestsRepository(driver) {
  async function applyLeave({ employee, type, from, to, days, reason, approverChain, isProxy = false }) {
    const existing = await driver.all('SELECT id FROM leave_requests');
    const id = computeNextPrefixedId(existing, 'LR-', 1042);
    const chain = approverChain || resolveApproverChain(type);

    await driver.run(
      `INSERT INTO leave_requests (id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [id, employee, type, from, to, Number(days || 1), reason, chain, Boolean(isProxy), 'Pending', formatTodayDisplay()]
    );

    const row = await driver.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
    return mapLeaveRequestRow(row);
  }

  async function applyProxyLeave({ adminName, reporteeName, type, from, to, days, reason }) {
    const existing = await driver.all('SELECT id FROM leave_requests');
    const id = computeNextPrefixedId(existing, 'LR-', 1042);
    const chain = `Proxy Year-End Leave by ${adminName || 'HR/Admin'}`;

    const result = await driver.tx(async (runner) => {
      await runner.run(
        `INSERT INTO leave_requests (id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [id, reporteeName, type || 'Earned Leave', from, to, Number(days || 1), reason, chain, true, 'Approved (Proxy)', formatTodayDisplay()]
      );
      const updatedBalance = await adjustBalanceUsed(runner, type || 'Earned Leave', Number(days || 1));
      const row = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      return {
        leaveRequest: mapLeaveRequestRow(row),
        updatedBalance,
      };
    });

    return result;
  }

  async function updateLeaveStatus(id, status) {
    return driver.tx(async (runner) => {
      const prev = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      if (!prev) {
        const err = new Error('Leave request not found.');
        err.status = 404;
        throw err;
      }

      await runner.run('UPDATE leave_requests SET status = $1 WHERE id = $2', [status, id]);
      let updatedBalance = null;
      if (prev.status === 'Pending' && status === 'Approved') {
        updatedBalance = await adjustBalanceUsed(runner, prev.type, Number(prev.days || 1));
      }
      const next = await runner.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
      return {
        leaveRequest: mapLeaveRequestRow(next),
        updatedBalance,
      };
    });
  }

  async function createLeaveRule(rule) {
    const id = rule.id || `rule-${Date.now()}`;
    await driver.run(
      `INSERT INTO leave_rules (
         id, code, leave_type, accrual_frequency, annual_quota, accrual_basis,
         sick_leave_rule, max_accumulation, auto_lapse, carry_forward_limit,
         encashment_limit, labour_category, employment_type, hierarchy_tier, govt_clause, state_name
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        id,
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

  async function raiseHrRequest({ category, subject, details, priority }) {
    const existing = await driver.all('SELECT id FROM hr_requests');
    const id = computeNextPrefixedId(existing, 'REQ-', 408);
    await driver.run(
      `INSERT INTO hr_requests (id, category, subject, details, priority, status, created_at_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, category, subject, details || '', priority || 'Normal', 'Awaiting Approval', formatTodayDisplay()]
    );
    const row = await driver.get('SELECT * FROM hr_requests WHERE id = $1', [id]);
    return mapHrRequestRow(row);
  }

  async function resolveHrRequest(id, status = 'Resolved') {
    await driver.run('UPDATE hr_requests SET status = $1 WHERE id = $2', [status, id]);
    const row = await driver.get('SELECT * FROM hr_requests WHERE id = $1', [id]);
    return row ? mapHrRequestRow(row) : null;
  }

  async function addReimbursement({ title, category, purpose, travelCity, travelDates, amount, date }) {
    const existing = await driver.all('SELECT id FROM reimbursements');
    const id = computeNextPrefixedId(existing, 'RMB-', 214);
    await driver.run(
      `INSERT INTO reimbursements (id, title, category, purpose, travel_city, travel_dates, amount, expense_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        title,
        category || 'Travel Request',
        purpose || '',
        travelCity || '',
        travelDates || '',
        Number(amount || 0),
        date || formatTodayDisplay(),
        'Pending',
      ]
    );
    const row = await driver.get('SELECT * FROM reimbursements WHERE id = $1', [id]);
    return mapReimbursementRow(row);
  }

  async function updateReimbursementStatus(id, status) {
    await driver.run('UPDATE reimbursements SET status = $1 WHERE id = $2', [status, id]);
    const row = await driver.get('SELECT * FROM reimbursements WHERE id = $1', [id]);
    return row ? mapReimbursementRow(row) : null;
  }

  async function createOffboardingRequest({ employeeId, employeeName, resignationDate, lastWorkingDay, noticeDays, reason, handoverNotes }) {
    const existing = await driver.all('SELECT id FROM offboarding_requests');
    const id = computeNextPrefixedId(existing, 'RES-', 201);

    const approvals = [
      { level: 1, roleKey: 'manager', title: 'Level 1 · Reporting Manager', approver: 'Arvind Mohanty', status: 'Pending', note: '' },
      { level: 2, roleKey: 'ops_admin', title: 'Level 2 · Operations Admin (Assets & Access)', approver: 'Rajesh Nair', status: 'Pending', note: '' },
      { level: 3, roleKey: 'hr_admin', title: 'Level 3 · HR Admin (Exit Interview & F&F)', approver: 'Neha Tiwari', status: 'Pending', note: '' },
      { level: 4, roleKey: 'super_admin', title: 'Level 4 · Super Admin / Finance Sign-off', approver: 'Vikramaditya Mehta', status: 'Pending', note: '' },
    ];
    const checklist = [
      { id: 'chk-1', label: 'Knowledge Transfer & Handover Doc Submitted', done: Boolean(handoverNotes) },
      { id: 'chk-2', label: 'Company Laptop, Charger & RFID Card Returned', done: false },
      { id: 'chk-3', label: 'Full & Final Settlement / Leave Encashment Verified', done: false },
      { id: 'chk-4', label: 'Exit Interview Completed', done: false },
    ];

    await driver.run(
      `INSERT INTO offboarding_requests (
         id, employee_id, employee_name, resignation_date, last_working_day, notice_days,
         reason, handover_notes, approvals, checklist, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        employeeId || 'EMP1001',
        employeeName,
        resignationDate || formatTodayDisplay(),
        lastWorkingDay,
        Number(noticeDays || 60),
        reason,
        handoverNotes || '',
        JSON.stringify(approvals),
        JSON.stringify(checklist),
        'Pending L1 Manager',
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

    if (actorRole !== 'super_admin' && actorRole !== 'admin' && actorRole !== targetStep.roleKey) {
      const err = new Error(`Only ${targetStep.title} or Company/Super Admin can action this level.`);
      err.status = 403;
      throw err;
    }

    const updatedApprovals = item.approvals.map((step) =>
      step.level === targetLevel
        ? {
            ...step,
            status: decision,
            approver: approverName || step.approver,
            note: note || step.note,
          }
        : step
    );

    let overallStatus = item.status;
    if (decision === 'Rejected') {
      overallStatus = `Rejected at L${targetLevel}`;
    } else if (updatedApprovals.every((s) => s.status === 'Approved')) {
      overallStatus = 'Approved for Relieving';
    } else {
      const nextPending = updatedApprovals.find((s) => s.status === 'Pending');
      overallStatus = nextPending ? `Pending L${nextPending.level} ${nextPending.title.split('·')[1]?.trim() || ''}`.trim() : 'In Review';
    }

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
