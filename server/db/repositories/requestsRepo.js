import {
  computeNextPrefixedId,
  formatTodayDisplay,
  mapHrRequestRow,
  mapLeaveBalanceRow,
  mapLeaveRequestRow,
  mapReimbursementRow,
} from '../mappers.js';

export function createRequestsRepository(driver) {
  return {
    async applyLeave({ employee = 'Ayush Kumar Jena', type, from, to, days, reason }) {
      const nowIso = new Date().toISOString();
      const appliedOn = formatTodayDisplay();

      return driver.tx(async (tx) => {
        const existing = await tx.all('SELECT id FROM leave_requests');
        const id = computeNextPrefixedId(existing, 'LR-', 1042);
        await tx.run(
          `INSERT INTO leave_requests (id, employee, type, from_date, to_date, days, reason, status, applied_on, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending', $8, $9)`,
          [id, employee, type, from, to, Number(days), reason.trim(), appliedOn, nowIso]
        );
        const created = await tx.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
        return mapLeaveRequestRow(created);
      });
    },

    async updateLeaveStatus(id, status) {
      return driver.tx(async (tx) => {
        const existing = await tx.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
        if (!existing) return null;

        await tx.run('UPDATE leave_requests SET status = $1 WHERE id = $2', [status, id]);

        if (status === 'Approved' && existing.status !== 'Approved') {
          const bal = await tx.get('SELECT * FROM leave_balances WHERE type = $1', [existing.type]);
          if (bal) {
            const nextUsed = Math.min(Number(bal.total), Number(bal.used) + Number(existing.days));
            await tx.run('UPDATE leave_balances SET used = $1 WHERE id = $2', [nextUsed, bal.id]);
          }
        }

        const updated = await tx.get('SELECT * FROM leave_requests WHERE id = $1', [id]);
        const balances = await tx.all('SELECT * FROM leave_balances ORDER BY id ASC');

        return {
          request: mapLeaveRequestRow(updated),
          leaveBalances: balances.map(mapLeaveBalanceRow),
        };
      });
    },

    async raiseHrRequest({ category, subject, priority = 'Normal' }) {
      const nowIso = new Date().toISOString();
      const createdAtLabel = formatTodayDisplay();

      return driver.tx(async (tx) => {
        const existing = await tx.all('SELECT id FROM hr_requests');
        const id = computeNextPrefixedId(existing, 'REQ-', 408);
        await tx.run(
          `INSERT INTO hr_requests (id, category, subject, priority, status, created_at_label, created_at)
           VALUES ($1, $2, $3, $4, 'Awaiting Approval', $5, $6)`,
          [id, category, subject.trim(), priority, createdAtLabel, nowIso]
        );
        const created = await tx.get('SELECT * FROM hr_requests WHERE id = $1', [id]);
        return mapHrRequestRow(created);
      });
    },

    async resolveHrRequest(id) {
      await driver.run("UPDATE hr_requests SET status = 'Resolved' WHERE id = $1", [id]);
      const updated = await driver.get('SELECT * FROM hr_requests WHERE id = $1', [id]);
      return updated ? mapHrRequestRow(updated) : null;
    },

    async addReimbursement({ title, amount, category }) {
      const nowIso = new Date().toISOString();
      const expenseDate = formatTodayDisplay();

      return driver.tx(async (tx) => {
        const existing = await tx.all('SELECT id FROM reimbursements');
        const id = computeNextPrefixedId(existing, 'RMB-', 214);
        await tx.run(
          `INSERT INTO reimbursements (id, title, category, amount, expense_date, status, created_at)
           VALUES ($1, $2, $3, $4, $5, 'Pending', $6)`,
          [id, title.trim(), category, Number(amount), expenseDate, nowIso]
        );
        const created = await tx.get('SELECT * FROM reimbursements WHERE id = $1', [id]);
        return mapReimbursementRow(created);
      });
    },

    async updateReimbursementStatus(id, status) {
      await driver.run('UPDATE reimbursements SET status = $1 WHERE id = $2', [status, id]);
      const updated = await driver.get('SELECT * FROM reimbursements WHERE id = $1', [id]);
      return updated ? mapReimbursementRow(updated) : null;
    },
  };
}
