-- Trusent Group Multi-Company HRMS Portal
-- Compatible with PostgreSQL 14+ and Supabase Postgres

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  shift TEXT NOT NULL DEFAULT 'General Shift (10:00 AM – 06:00 PM)',
  website TEXT NOT NULL DEFAULT '',
  office_address TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT 'Gurugram HQ',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  company_id TEXT,
  employee_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'employee',
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  session_version INTEGER NOT NULL DEFAULT 1,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  tutorial_done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Gurugram Office',
  city TEXT NOT NULL DEFAULT 'Gurugram',
  employment_type TEXT NOT NULL DEFAULT 'Full-Time Employee',
  reporting_manager_id TEXT,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Present',
  check_in TEXT NOT NULL DEFAULT '09:30 AM',
  salary_monthly INTEGER NOT NULL DEFAULT 0,
  joining_date TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_profiles (
  persona_key TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Times are milliseconds since 1970. code_hash, tries, sends: the code that is waiting. verified_*: the last confirmed pair.
CREATE TABLE IF NOT EXISTS contact_verifications (
  employee_id TEXT PRIMARY KEY,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  code_hash TEXT,
  expires_at BIGINT NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  sent_at BIGINT NOT NULL,
  window_start BIGINT NOT NULL,
  sends INTEGER NOT NULL DEFAULT 1,
  verified_mobile TEXT,
  verified_email TEXT,
  verified_at BIGINT
);

CREATE TABLE IF NOT EXISTS punch_state (
  employee_id TEXT PRIMARY KEY,
  is_checked_in BOOLEAN NOT NULL DEFAULT TRUE,
  check_in_time TEXT,
  check_out_time TEXT,
  total_hours TEXT,
  last_punch_out TEXT,
  punch_date TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS punch_logs (
  id SERIAL PRIMARY KEY,
  employee_id TEXT NOT NULL,
  action TEXT NOT NULL,
  event_time TEXT NOT NULL,
  work_location TEXT,
  punch_date TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  accuracy_m DOUBLE PRECISION,
  is_proxy BOOLEAN NOT NULL DEFAULT FALSE,
  proxy_by_id TEXT,
  proxy_by_name TEXT,
  proxy_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_regularizations (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  employee_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  mode_label TEXT NOT NULL,
  dates JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT NOT NULL,
  session TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  in_time TEXT,
  out_time TEXT,
  punched_in TEXT,
  punched_out TEXT,
  decided_by TEXT,
  decided_role TEXT,
  decided_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_balances (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  employee_id TEXT,
  decided_by TEXT,
  decided_role TEXT,
  decided_at TEXT,
  edited_by TEXT,
  edited_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hr_requests (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Normal',
  status TEXT NOT NULL DEFAULT 'Awaiting Approval',
  employee_id TEXT,
  sent_to TEXT,
  created_at_label TEXT NOT NULL,
  decided_by TEXT,
  decided_role TEXT,
  decided_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reimbursements (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  travel_city TEXT NOT NULL DEFAULT '',
  travel_dates TEXT NOT NULL DEFAULT '',
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  expense_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  employee_id TEXT,
  decided_by TEXT,
  decided_role TEXT,
  decided_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_records (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  title TEXT NOT NULL,
  tag TEXT NOT NULL,
  body TEXT NOT NULL,
  image_url TEXT,
  notice_date TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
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
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  title TEXT NOT NULL,
  time_label TEXT NOT NULL,
  unread BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One row per employee and tax year (tax_year 2026 = April 2026 to March 2027)
CREATE TABLE IF NOT EXISTS payroll_records (
  employee_id TEXT NOT NULL,
  tax_year INTEGER NOT NULL,
  salary JSONB,
  declaration JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (employee_id, tax_year)
);

-- Proofs of the claims in a tax declaration, and the yearly tax certificate. uploaded_at: milliseconds since 1970.
CREATE TABLE IF NOT EXISTS payroll_proofs (
  employee_id TEXT NOT NULL,
  tax_year INTEGER NOT NULL,
  claim TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file TEXT NOT NULL,
  amount BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending',
  note TEXT NOT NULL DEFAULT '',
  decided_by TEXT,
  decided_role TEXT,
  decided_at TEXT,
  uploaded_at BIGINT NOT NULL,
  PRIMARY KEY (employee_id, tax_year, claim)
);

-- Every change, query and download made in the Super Admin database console
CREATE TABLE IF NOT EXISTS database_audit (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  action TEXT NOT NULL,
  table_name TEXT,
  details TEXT NOT NULL DEFAULT '',
  before_data JSONB,
  after_data JSONB
);

-- Problems reported to the Super Admin. Times are milliseconds since 1970. screenshot is a small picture as a data URL.
CREATE TABLE IF NOT EXISTS support_tickets (
  id SERIAL PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'cmp-trusent',
  employee_id TEXT NOT NULL,
  raised_by TEXT NOT NULL,
  raised_role TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  screenshot TEXT,
  status TEXT NOT NULL DEFAULT 'Open',
  reply TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
