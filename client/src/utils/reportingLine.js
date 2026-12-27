const CAN_APPROVE = ['manager', 'hr_admin'];

/** People who can be this employee's reporting manager: they can sign in and approve, and they are not in the employee's own team. */
export function managerChoices(employees, users, employeeId) {
  const approvers = new Set(users.filter((u) => CAN_APPROVE.includes(u.role) && u.isActive).map((u) => u.employeeId));
  const bossOf = new Map(employees.map((e) => [e.id, e.reportingManagerId]));

  const reportsToEmployee = (id) => {
    const seen = new Set();
    for (let current = id; current && !seen.has(current); current = bossOf.get(current)) {
      if (current === employeeId) return true;
      seen.add(current);
    }
    return false;
  };
  return employees.filter((e) => approvers.has(e.id) && !(employeeId && reportsToEmployee(e.id)));
}
