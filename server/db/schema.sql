-- Trusent Consulting Pvt Ltd HRMS Portal
-- Compatible with PostgreSQL 14+ and Supabase Postgres

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'employee',
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Gurugram Office',
  city TEXT NOT NULL DEFAULT 'Gurugram',
  employment_type TEXT NOT NULL DEFAULT 'Full-Time Employee',
  reporting_manager_id TEXT DEFAULT 'EMP1006',
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Present',
  check_in TEXT NOT NULL DEFAULT '09:30 AM',
  salary_monthly INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_profiles (
  persona_key TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS punch_state (
  employee_id TEXT PRIMARY KEY,
  is_checked_in BOOLEAN NOT NULL DEFAULT TRUE,
  check_in_time TEXT,
  check_out_time TEXT,
  total_hours TEXT,
  last_punch_out TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS punch_logs (
  id SERIAL PRIMARY KEY,
  employee_id TEXT NOT NULL,
  action TEXT NOT NULL,
  event_time TEXT NOT NULL,
  work_location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_regularizations (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  mode_label TEXT NOT NULL,
  dates JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT NOT NULL,
  session TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_balances (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  code TEXT NOT NULL,
  used NUMERIC(6, 1) NOT NULL DEFAULT 0,
  total NUMERIC(6, 1) NOT NULL DEFAULT 0,
  carry_forward NUMERIC(6, 1) NOT NULL DEFAULT 0,
  lapsed NUMERIC(6, 1) NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#16a34a'
);

CREATE TABLE IF NOT EXISTS leave_rules (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  leave_type TEXT NOT NULL,
  accrual_frequency TEXT NOT NULL DEFAULT 'Monthly',
  annual_quota NUMERIC(6, 1) NOT NULL DEFAULT 12,
  accrual_basis TEXT NOT NULL DEFAULT 'Pro-rata from Date of Joining',
  sick_leave_rule TEXT NOT NULL DEFAULT 'Credited monthly; medical certificate after 2 days',
  max_accumulation NUMERIC(6, 1) NOT NULL DEFAULT 30,
  auto_lapse BOOLEAN NOT NULL DEFAULT TRUE,
  carry_forward_limit NUMERIC(6, 1) NOT NULL DEFAULT 15,
  encashment_limit NUMERIC(6, 1) NOT NULL DEFAULT 15,
  labour_category TEXT NOT NULL DEFAULT 'Employee',
  employment_type TEXT NOT NULL DEFAULT 'Full-Time Employee',
  hierarchy_tier TEXT NOT NULL DEFAULT 'All Staff',
  govt_clause TEXT NOT NULL DEFAULT 'State Government',
  state_name TEXT NOT NULL DEFAULT 'Haryana',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS holidays (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  holiday_date TEXT NOT NULL,
  month_label TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'All Cities',
  holiday_type TEXT NOT NULL DEFAULT 'Fixed',
  govt_clause TEXT NOT NULL DEFAULT 'Central / State',
  icon_key TEXT NOT NULL DEFAULT 'national',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id TEXT PRIMARY KEY,
  employee TEXT NOT NULL,
  type TEXT NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  days INTEGER NOT NULL DEFAULT 1,
  reason TEXT NOT NULL,
  approver_chain TEXT NOT NULL DEFAULT 'Reporting Manager → HR Admin',
  is_proxy BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Pending',
  applied_on TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hr_requests (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Normal',
  status TEXT NOT NULL DEFAULT 'Awaiting Approval',
  created_at_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reimbursements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  travel_city TEXT NOT NULL DEFAULT '',
  travel_dates TEXT NOT NULL DEFAULT '',
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  expense_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_records (
  id TEXT PRIMARY KEY,
  employee_name TEXT NOT NULL,
  email TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Gurugram',
  joining_date TEXT NOT NULL,
  mail_draft_sent BOOLEAN NOT NULL DEFAULT FALSE,
  mail_subject TEXT NOT NULL DEFAULT '',
  mail_body TEXT NOT NULL DEFAULT '',
  documents_uploaded BOOLEAN NOT NULL DEFAULT FALSE,
  digital_signed BOOLEAN NOT NULL DEFAULT FALSE,
  declaration_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  nomination_status TEXT NOT NULL DEFAULT 'Pending',
  insurance_status TEXT NOT NULL DEFAULT 'Pending',
  uan_number TEXT NOT NULL DEFAULT '',
  pf_number TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'In Progress',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS offboarding_requests (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  resignation_date TEXT NOT NULL,
  last_working_day TEXT NOT NULL,
  notice_days INTEGER NOT NULL DEFAULT 60,
  reason TEXT NOT NULL,
  handover_notes TEXT NOT NULL DEFAULT '',
  approvals JSONB NOT NULL DEFAULT '[]'::jsonb,
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Pending L1 Manager',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tag TEXT NOT NULL,
  body TEXT NOT NULL,
  notice_date TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  icon_key TEXT NOT NULL DEFAULT 'conduct',
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  updated_label TEXT NOT NULL,
  summary TEXT NOT NULL,
  pdf_name TEXT,
  points JSONB NOT NULL DEFAULT '[]'::jsonb,
  acknowledged_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  time_label TEXT NOT NULL,
  unread BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
