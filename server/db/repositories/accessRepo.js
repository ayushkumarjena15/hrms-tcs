import { httpError } from '../../utils/httpError.js';

const ADMINS = ['super_admin', 'hr_admin'];

/**
 * SQL condition for the records a person may see within a company.
 * Parameter $1 = companyId, $2 = the person's employee ID (when applicable).
 * HR sees everyone in their company, a manager sees their own and their team's, an employee sees only their own.
 */
export function visibleTo(user, companyId) {
  if (ADMINS.includes(user.role)) return { where: 'company_id = $1', params: [companyId] };
  if (user.role === 'manager') {
    return {
      where: 'company_id = $1 AND (employee_id = $2 OR employee_id IN (SELECT id FROM employees WHERE reporting_manager_id = $2 AND company_id = $1))',
      params: [companyId, user.employeeId],
    };
  }
  return { where: 'company_id = $1 AND employee_id = $2', params: [companyId, user.employeeId] };
}

const HAS_MANAGER = `employee_id IN (
  SELECT e.id FROM employees e JOIN users u ON u.employee_id = e.reporting_manager_id
  WHERE u.role IN ('manager', 'hr_admin') AND u.is_active = TRUE)`;
const IN_TEAM = 'employee_id IN (SELECT id FROM employees WHERE reporting_manager_id = $2)';

/**
 * HR requests a person may see. A grievance goes only to the reporting manager, or to HR Admin when there is no manager
 * who can sign in. Older grievances (without sent_to) were promised to HR only, so the manager still does not see them.
 */
export function visibleHrRequests(user, companyId) {
  const { where, params } = visibleTo(user, companyId);
  const other = "LOWER(category) NOT LIKE '%grievance%'";
  if (user.role === 'super_admin') return { where: `${where} AND (${other} OR sent_to IS NULL)`, params };
  if (user.role === 'hr_admin') {
    return {
      where: `${where} AND (${other} OR employee_id = $2 OR sent_to IS NULL OR ${IN_TEAM} OR NOT ${HAS_MANAGER})`,
      params: [companyId, user.employeeId],
    };
  }
  if (user.role === 'manager') return { where: `${where} AND (${other} OR employee_id = $2 OR sent_to = 'manager')`, params };
  return { where, params };
}

export function createAccessRepository(driver) {
  function assertSameCompany(user, recordCompanyId, activeCompanyId) {
    const rowCid = recordCompanyId || 'cmp-trusent';
    if (user.role !== 'super_admin') {
      const userCid = user.companyId || 'cmp-trusent';
      if (rowCid !== userCid) {
        throw httpError(403, 'You can only manage records belonging to your company.');
      }
    }
    if (activeCompanyId && rowCid !== activeCompanyId) {
      throw httpError(403, 'This record belongs to another company. Switch companies to manage it.');
    }
  }

  function assertIsApprover(user) {
    if (user.role === 'super_admin') {
      throw httpError(403, 'A Super Admin can view and edit records. Approvals are done by the reporting manager or HR Admin.');
    }
  }

  /** Throws unless this person may decide on the employee's request. Nobody decides on their own. */
  async function assertCanDecideFor(user, employeeId, recordCompanyId, activeCompanyId) {
    assertSameCompany(user, recordCompanyId, activeCompanyId);
    if (employeeId && employeeId === user.employeeId) {
      throw httpError(403, 'You cannot approve or change your own request.');
    }
    if (user.role === 'hr_admin') return;
    const member =
      user.role === 'manager' &&
      employeeId &&
      (await driver.get('SELECT id FROM employees WHERE id = $1 AND reporting_manager_id = $2 AND company_id = $3', [
        employeeId,
        user.employeeId,
        user.companyId || 'cmp-trusent',
      ]));
    if (!member) throw httpError(403, 'This person is not in your team.');
  }

  const OWNED = {
    leave: 'leave_requests',
    hrRequest: 'hr_requests',
    reimbursement: 'reimbursements',
    regularization: 'attendance_regularizations',
    offboarding: 'offboarding_requests',
  };

  async function getRecordOwner(kind, id) {
    const row = await driver.get(`SELECT * FROM ${OWNED[kind]} WHERE id = $1`, [id]);
    if (!row) throw httpError(404, 'Record not found.');
    return row;
  }

  async function assertCanDecideOn(user, kind, id, activeCompanyId) {
    assertIsApprover(user);
    const row = await getRecordOwner(kind, id);
    if (kind === 'hrRequest') {
      const { where, params } = visibleHrRequests(user, row.company_id);
      const mine = await driver.get(`SELECT id FROM hr_requests WHERE ${where} AND id = $${params.length + 1}`, [...params, id]);
      if (!mine) throw httpError(403, 'This request was not sent to you.');
    }
    await assertCanDecideFor(user, row.employee_id, row.company_id, activeCompanyId);
    return row;
  }

  /** Tax proofs hold private papers, so only HR Admin decides on them. */
  async function assertCanDecideOnPayroll(user, employeeId, activeCompanyId) {
    assertIsApprover(user);
    if (user.role !== 'hr_admin') throw httpError(403, 'Tax proofs are checked by HR Admin only.');
    const employee = await assertCompanyRecordAccess('employees', employeeId, user, activeCompanyId);
    await assertCanDecideFor(user, employeeId, employee.company_id, activeCompanyId);
  }

  /** The person, or HR within the same company, may remove a request that is still pending. */
  async function assertCanWithdraw(user, kind, id, activeCompanyId) {
    const row = await getRecordOwner(kind, id);
    assertSameCompany(user, row.company_id, activeCompanyId);
    if (ADMINS.includes(user.role)) return;
    if (row.employee_id !== user.employeeId) throw httpError(403, 'You can only remove your own request.');
    if (row.status !== 'Pending') throw httpError(400, 'Only a pending request can be removed.');
  }

  /** Onboarding records hold statutory details: HR sees all in their company, a manager only their department. */
  async function assertCanOpenOnboarding(user, id, activeCompanyId) {
    const row = await driver.get('SELECT company_id, department FROM onboarding_records WHERE id = $1', [id]);
    if (!row) throw httpError(404, 'Onboarding record not found.');
    assertSameCompany(user, row.company_id, activeCompanyId);
    if (!ADMINS.includes(user.role) && row.department !== user.department) {
      throw httpError(403, 'This record belongs to another department.');
    }
  }

  /** Ensures a company-scoped record belongs to the actor's active/allowed company. */
  async function assertCompanyRecordAccess(table, id, user, activeCompanyId) {
    const row = await driver.get(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    if (!row) throw httpError(404, 'Record not found.');
    assertSameCompany(user, row.company_id, activeCompanyId);
    return row;
  }

  /** Ensures only HR Admin (own company) or Reporting Manager (direct reportees) can act for an employee. */
  async function assertCanActForEmployee(user, employeeId, activeCompanyId) {
    assertIsApprover(user);
    const emp = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    if (!emp) throw httpError(404, 'Employee not found.');
    if (emp.id === user.employeeId) {
      throw httpError(403, 'Use your own Punch In / Punch Out card to mark your attendance.');
    }
    await assertCanDecideFor(user, emp.id, emp.company_id, activeCompanyId);
    return emp;
  }

  return {
    assertIsApprover,
    assertCanDecideOn,
    assertCanDecideOnPayroll,
    assertCanActForEmployee,
    assertCanWithdraw,
    assertCanOpenOnboarding,
    assertCompanyRecordAccess,
  };
}
