/**
 * Steps of the first-use tutorial. menu: the page that opens. target: what is highlighted, if not the menu item.
 * points can differ by role; a step without points for a role is left out.
 */
const STEPS = [
  {
    menu: 'home',
    title: 'Dashboard',
    points: {
      employee: [
        'This is your first page every day.',
        'Press Punch In when you start work and Punch Out when you finish. Allow location when the browser asks.',
        'You also see your leave balance, notices, documents and company rules here.',
      ],
      manager: [
        'This is your first page every day.',
        'Press Punch In when you start work and Punch Out when you finish. Allow location when the browser asks.',
        'You also see your leave balance, notices, documents and company rules here.',
        'Scroll down to accept or reject the waiting requests of your team.',
      ],
      hr_admin: [
        'This is your first page every day.',
        'Press Punch In when you start work and Punch Out when you finish. Allow location when the browser asks.',
        'Scroll down to accept or reject waiting requests and to see the numbers of the whole company.',
      ],
    },
  },
  {
    menu: 'my-team',
    title: 'My Team',
    points: {
      manager: ['See everybody who works under you: who is working now, on leave or not in yet.', 'You also see their punch times and how many requests wait for you.'],
    },
  },
  {
    menu: 'role-workspace',
    title: 'Role Governance',
    points: {
      manager: ['Everything your team is waiting for is on one page: leave, claims and attendance corrections.', 'Press Accept or Reject on each one.'],
      hr_admin: ['The HR Admin Control Center is at the top: leave rules, proxy attendance, payroll, policies, notices and new employees.', 'Below it: users and roles, company settings, notices, onboarding and exits.'],
    },
  },
  {
    menu: 'attendance',
    title: 'Attendance',
    points: {
      employee: ['See your punches, work hours and the monthly calendar.', 'Punched at the wrong time, or forgot? Press Correct a Punch and give the right time. Your manager or HR accepts it.'],
      manager: ['See your own punches and the monthly calendar.', 'Accept or reject attendance corrections from your team.', 'If a team member cannot punch, use Proxy Attendance.'],
      hr_admin: ['See punches, places and work hours of all employees.', 'Set the rules for attendance correction, and accept or reject requests.', 'If someone cannot punch, use Proxy Attendance.'],
    },
  },
  {
    menu: 'leaves',
    title: 'Leave Tracker',
    points: {
      employee: ['See how much leave you have left, and the holiday list.', 'Press Apply Leave to send a request. It goes to your manager and HR.', 'Plans changed? Press Withdraw while the request is still pending.'],
      manager: ['Apply for your own leave here.', 'Accept or reject leave requests from your team.', 'The holiday list is here too.'],
      hr_admin: ['My Leave shows your own leave. Press Apply Leave to send a request.', 'Employee Requests shows the leave of all employees. Accept, reject or edit a request there.', 'Change leave types, leave rules and the holiday calendar.'],
    },
  },
  {
    menu: 'payroll',
    title: 'Payroll',
    points: {
      employee: ['See your salary, payslips and income tax for the year, 1 April to 31 March.', 'Press Download PDF to keep your payslip or tax slip.', 'Use the Tax Calculator to compare the old and new tax regime.', 'In the old regime, add a proof for each claim under Tax Proofs by 15 January.'],
      manager: ['See your own salary, payslips and income tax for the year, 1 April to 31 March.', 'Press Download PDF to keep your payslip or tax slip.', 'Use the Tax Calculator to compare the old and new tax regime.', 'In the old regime, add a proof for each claim under Tax Proofs by 15 January.'],
      hr_admin: ['Open the payroll of any employee and set the salary.', 'The Payroll Report shows what to check: proofs to approve, missing PAN, and more.', 'Your own payslip and tax are here too.'],
    },
  },
  {
    menu: 'reimbursements',
    title: 'Reimbursements',
    points: {
      employee: ['Claim money for travel, leave travel or medical bills.', 'Press New Reimbursement / Claim, fill the form and follow its status here.'],
      manager: ['Send your own claims with New Reimbursement / Claim.', 'Accept or reject claims from your team.'],
      hr_admin: ['Accept or reject claims from employees.', 'You can send your own claims here too.'],
    },
  },
  {
    menu: 'requests',
    title: 'HR Requests',
    points: {
      employee: ['Ask for something: a laptop, an ID card or a letter.', 'A private grievance goes only to your reporting manager.', 'Follow the status in the list below.'],
      manager: ['Ask HR for something, or resolve requests from your team.', 'Grievances from your team come only to you.'],
      hr_admin: ['Requests from employees come here. A grievance goes to their reporting manager, and comes here only if they have none.', 'Press Resolve when one is done.'],
    },
  },
  {
    menu: 'onboarding',
    title: 'Onboarding',
    points: {
      manager: ['Follow new people who are joining your department.'],
      hr_admin: ['Add a new joiner and follow their documents and UAN, PF and ESIC numbers.'],
    },
  },
  {
    menu: 'offboarding',
    title: 'Offboarding',
    points: {
      employee: ['If you decide to leave the company, submit your resignation here.', 'It is approved first by your manager, then by HR.'],
      manager: ['Resignations from your team come to you first, then to HR.', 'Your own resignation is also sent from here.'],
      hr_admin: ['Give the final approval for people who are leaving, after their manager.'],
    },
  },
  {
    menu: 'policies',
    title: 'Company Policy',
    points: {
      employee: ['Press View Details and read each policy.', 'Then tick the box and confirm, so that it shows as Read.'],
      manager: ['Press View Details and read each policy.', 'Then tick the box and confirm, so that it shows as Read.'],
      hr_admin: ['Add, change or remove company policies.', 'See who has read each policy and who has not.'],
    },
  },
  {
    menu: 'helpdesk',
    title: 'Help Desk',
    points: ['Ask the assistant a question, or read the common questions and answers.'],
  },
  {
    menu: 'tickets',
    title: 'Support Tickets',
    points: ['Is something on this website not working? Send a ticket to the Super Admin.', 'Write the problem, add a screenshot, and read the reply here.'],
  },
  {
    menu: 'employees',
    title: 'Employee Directory',
    points: {
      hr_admin: ['Press Add Employee, choose the role: Employee or Manager, and who they work under.', 'Copy the temporary password when it appears. It is shown only once.', 'You can also reset a password, block a login or edit details here.'],
    },
  },
  {
    menu: 'settings',
    title: 'Settings',
    points: ['Change your password and choose your notifications.'],
  },
  {
    menu: 'profile',
    target: 'profile',
    title: 'Your profile',
    points: [
      'Press your name at the top right to open your profile, digital ID card or to sign out.',
      'Fill in your details. The bar shows how much of your profile is complete.',
      'You can open this tutorial again from the same menu.',
    ],
  },
];

export function getTutorialSteps(role) {
  return STEPS.map(({ points, target, ...step }) => ({
    ...step,
    target: target || step.menu,
    points: Array.isArray(points) ? points : points[role],
  })).filter((step) => step.points);
}
