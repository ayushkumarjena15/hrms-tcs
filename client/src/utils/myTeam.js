export const EMPLOYMENT_LABELS = {
  active: { label: 'Active', className: 'pill-green' },
  notice: { label: 'On notice', className: 'pill-amber' },
  exited: { label: 'Exited', className: 'pill-muted' },
};

/**
 * Employee records carry no active/exited flag, so it is derived from offboarding:
 * exited = every level approved and the last working day is over;
 * on notice = any other resignation that was not rejected (still an active employee).
 */
export function getEmployment(exitRequest) {
  if (!exitRequest || exitRequest.status.startsWith('Rejected')) return 'active';
  const lastDay = new Date(exitRequest.lastWorkingDay);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return exitRequest.status === 'Approved for Relieving' && lastDay < startOfToday ? 'exited' : 'notice';
}

/**
 * The people who work under a manager, with how each stands right now.
 * teamPunches: today's punches. waitingLists: { menu, label, list } for each kind of request a manager decides on.
 */
export function teamOf(managerId, { employees, teamPunches, offboardingRequests, waitingLists }) {
  return employees
    .filter((e) => managerId && e.reportingManagerId === managerId)
    .map((e) => {
      const punch = (action) => teamPunches.find((p) => p.employeeId === e.id && p.action === action);
      const punchIn = punch('Check-In');
      const punchOut = punch('Check-Out');
      // Requests arrive newest first, so this is the latest resignation.
      const exitRequest = offboardingRequests.find((r) => r.employeeId === e.id);
      const employment = getEmployment(exitRequest);
      let now = { label: e.status, badge: { Present: 'present', Late: 'late', 'On Leave': 'holiday' }[e.status] || 'noRecord' };
      if (employment === 'exited') now = { label: '—', badge: 'noRecord' };
      else if (punchOut) now = { label: 'Work finished', badge: 'noRecord' };
      else if (punchIn) now = { label: 'Working now', badge: 'present' };
      return {
        ...e,
        employment,
        lastWorkingDay: exitRequest?.lastWorkingDay,
        now,
        inTime: e.checkIn || punchIn?.time || '',
        outTime: punchOut?.time || '',
        place: (punchOut || punchIn)?.location || '',
        waiting: waitingLists
          .map(({ list, ...page }) => ({
            ...page,
            count: list.filter((r) => r.employeeId === e.id && r.status === 'Pending').length,
          }))
          .filter((w) => w.count > 0),
      };
    });
}
