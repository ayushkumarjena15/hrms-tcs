export const OFFBOARDING_PROCESS_STEPS = [
  {
    step: 1,
    title: 'Submit Formal Resignation & Handover Plan',
    owner: 'Employee',
    sla: 'Day 0',
    detail: 'Specify reason, proposed Last Working Day (standard 60-day notice), and KT summary.',
  },
  {
    step: 2,
    title: 'Level 1 · Reporting Manager Review & KT Acceptance',
    owner: 'Manager',
    sla: 'Within 48 hrs',
    detail: 'Manager accepts or negotiates notice buyout/early release and verifies project handover.',
  },
  {
    step: 3,
    title: 'Level 2 · HR Admin Asset Recovery, Exit Interview & F&F',
    owner: 'HR Admin',
    sla: 'LWD',
    detail: 'Recover laptop & RFID badge, complete exit survey, and calculate Earned Leave encashment per Labour Clause.',
  },
  {
    step: 4,
    title: 'Final Settlement & Relieving Letter',
    owner: 'HR Admin',
    sla: 'LWD + 15 days',
    detail: 'Release Full & Final settlement slip, Experience Certificate, and Form 16 (View-Only on web; Mobile download).',
  },
];

export const HELPDESK_FAQS = [
  {
    id: 'faq-1',
    category: 'Security & Downloads',
    question: 'Why are payslips, offer letters, and policy PDFs marked View-Only without a Download button?',
    answer:
      'Per Trusent Data Security Policy, web browsers restrict direct file downloads, right-click saves, PrintScreen triggers, and printing. Authorized PDF downloads are exclusively enabled inside the verified Trusent Mobile App.',
  },
  {
    id: 'faq-2',
    category: 'Attendance & Regularization',
    question: 'I punched at the wrong time, or forgot to punch. What can I do?',
    answer:
      'Open Attendance → Correct a Punch, choose the day and give the right time with a reason. Your reporting manager or HR Admin accepts or rejects it. After it is accepted, your attendance shows the corrected time and the name of the person who accepted it.',
  },
  {
    id: 'faq-3',
    category: 'Leave & Proxy Leave',
    question: 'How does year-end Auto-Lapse, Carry Forward, or Admin Proxy Leave work?',
    answer:
      'Leave Rules under Admin Governance define Max Accumulation caps and Carry Forward limits. If a reportee has unavailed balance near year-end, Admins can log a Proxy Leave specifying the Reportee Name.',
  },
  {
    id: 'faq-4',
    category: 'Payroll & Tax Regime',
    question: 'Can I declare 80C / HRA / 80D investments under the New Tax Regime?',
    answer:
      'No. The New Regime only gives the ₹75,000 standard deduction. These claims count in the Old Regime. Open Payroll → Tax Calculator to compare both regimes for the year 1 April to 31 March. In the Old Regime, add a proof for each claim under Tax Proofs by 15 January. HR Admin approves it, and from January only approved claims are counted.',
  },
  {
    id: 'faq-5',
    category: 'Offboarding & Resignation',
    question: 'How many levels of approval are needed after submitting a resignation?',
    answer:
      'Two levels: L1 Reporting Manager, then L2 HR Admin (assets, exit interview, leave encashment and final settlement).',
  },
];
