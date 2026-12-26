# HRMS Portal — Full-Stack (React + Express + SQLite / PostgreSQL)

Interactive HRMS employee & HR workspace built with **React (Vite)** in `client/` and a modular **Node.js + Express** backend in `server/` that automatically persists all data in a **local SQLite database (`server/data/hrms.db`)** right out of the box, with seamless optional **PostgreSQL / Supabase** support via `DATABASE_URL`.

## 1. Quick Start

```powershell
# Install dependencies (client + server)
npm.cmd run install:all

# Start Express API (:5000) + React Vite client (:5173) together
npm.cmd run dev
```

A new database starts with the company, its leave rules and the official holidays, and no people. Create the first Super Admin, then add employees in Employee Directory:

```powershell
npm.cmd --prefix server run create-admin -- --name "Full Name" --email name@company.com
```

People log in with their employee code and password. Email is not accepted.

## Database screen (Super Admin)

Sign in as a Super Admin and open **Database** in the menu. It works on both SQLite and PostgreSQL, so no separate database website or account is needed.

- It asks for your password again and stays open for 30 minutes.
- **Tables**: view, search, sort, add, edit, delete and download the rows of every table. Changes apply to the real data straight away.
- **SQL query**: read-only queries, up to 1,000 rows and 10 seconds each.
- **Activity log**: who opened the database, and every change, query and download. It cannot be edited from the app.
- Saved passwords are never shown. Create logins and reset passwords in Employee Directory.

### Going live with PostgreSQL

1. Create a **new, empty** PostgreSQL database. Give the app its own database user, and do not open the database to the public internet.
2. On the server, create `server/.env` from `server/.env.example`. Set `NODE_ENV=production`, a new `AUTH_SECRET`, `DATABASE_URL`, `CORS_ORIGINS`, and `PGSSL_CA` if your provider supplies a CA certificate.
3. Create the first Super Admin. The temporary password is shown once:
   `npm --prefix server run create-admin -- --name "Full Name" --email name@company.com`
4. Build the site with your API address in `VITE_API_URL`, then `npm run build`. Serve it over HTTPS.
5. HR adds employees in Employee Directory. Each new employee gets a temporary password and must change it at first login. A new password needs at least 10 characters with a capital letter, a small letter, a number and a symbol.

The server refuses to start in production with a weak secret.

### Live database on Supabase

1. In the Supabase dashboard, open Project Settings, then Database, and reset the database password if you do not know it.
2. Run `npm.cmd run connect-supabase` and type that password. It creates the tables and the first Super Admin, and saves the settings in `server/.env.live`. Never share or commit that file.
3. `npm.cmd run dev:live` runs the app on the live database. `npm.cmd run dev` uses a separate database on this computer. Run one at a time.

The app closes its tables to Supabase's public API, so the publishable key cannot read company data. The app does not use that key.

### Deploying on Vercel

`vercel.json` deploys two services on one domain: `client` (the site, all other paths) and `server` (the API, `/api/...`). The browser calls the API directly, so no service bindings are needed.

1. Create a new, empty PostgreSQL database (for Supabase, see above). In the Vercel project, set the function region close to it.
2. In the Vercel project, open Settings, then Environment Variables. Add `DATABASE_URL` and `AUTH_SECRET` (copy both from `server/.env.live`, or use a new random value of 32+ characters). Add `PGSSL_CA` with the certificate text if your provider has its own CA (not needed for Supabase). Do not add `VITE_API_URL`. Give Preview deployments a different database from Production.
3. Create the first Super Admin from your computer, in PowerShell:

   ```powershell
   $env:DATABASE_URL = "postgresql://..."
   npm.cmd --prefix server run create-admin -- --name "Full Name" --email name@company.com
   Remove-Item Env:DATABASE_URL
   ```

4. Deploy. The API does not start without `DATABASE_URL` and `AUTH_SECRET`.
5. The wrong-password limit is counted separately by each running server copy. Add a rate limit for `/api/auth/login` in the Vercel Firewall.

### Lost Super Admin password
`npm.cmd run reset-admin` makes a new temporary password for the app on this computer. `npm.cmd run reset-admin -- --live` does it for the live site.

### Email OTP (mobile number and email in Profile)
No code can be sent until a mailbox is connected. To use Gmail:

1. Turn on 2-Step Verification for the Gmail account, then create an app password at https://myaccount.google.com/apppasswords.
2. Run `npm.cmd run connect-email` and type the address and the app password. It sends a test email and saves the settings in `server/.env`. Add `-- --live` to save them in `server/.env.live`.
3. Restart the app. On Vercel, add `EMAIL_USER` and `EMAIL_PASSWORD` as environment variables.

The code proves that the email works. It does not prove that the mobile number belongs to the person: that needs SMS.

### Attendance corrections
A person who punched wrongly sends a request with the right time. The reporting manager or HR Admin accepts or rejects it. The accepted time is shown in the attendance with the name of the person who accepted it. The real punch is never changed. HR Admin sets the time limit (2 working days at the start) in Attendance.

## 2. Optional: Connect PostgreSQL

1. Copy `server/.env.example` to `server/.env`.
2. Set `DATABASE_URL=postgresql://user:password@host:5432/hrms_db`.
3. Restart `npm.cmd run dev` — the backend automatically switches to `pg`, executes [`server/db/schema.sql`](server/db/schema.sql) and adds the company, leave rules and holidays.

## 3. Project Architecture

```text
HRMS PROJECT/
├── package.json                          # Root workspace scripts (dev, build, db:init)
├── scripts/
│   └── dev.mjs                           # Concurrent server + client dev launcher
├── client/                               # Frontend (React 19 + Vite)
│   └── src/
│       ├── App.jsx                       # Auth gate, shell layout & route switch
│       ├── main.jsx                      # React DOM entry point
│       ├── api/
│       │   └── hrmsApi.js                # REST client with Bearer auth
│       ├── hooks/
│       │   └── useHrmsPortal.js          # Central state, auth session & API actions
│       ├── data/
│       │   ├── company.js                # Company details shown before login
│       │   ├── guides.js                 # Exit steps and help questions
│       │   ├── roles.js                  # Roles and what each may open
│       │   └── tutorialSteps.js          # First-login tutorial
│       ├── components/
│       │   ├── layout/                   # Sidebar.jsx, Topbar.jsx, BrandAssets.jsx
│       │   ├── dashboard/                # DashboardView.jsx, AdminDashboardView.jsx
│       │   └── modals/                   # SearchAndNotice, Request, FinanceAndDoc, Policy, Admin Modals
│       ├── pages/
│       │   ├── auth/                     # LoginView.jsx
│       │   ├── attendance/               # AttendancePage.jsx (Punch, Logs, Single/Multiple/Interval Reg)
│       │   ├── leaves/                   # LeaveTrackerPage.jsx
│       │   ├── finance/                  # Claims, payroll overview, payslip, tax calculator, tax proofs, forms, rules, payroll report
│       │   ├── people/                   # OrgChartView.jsx, EmployeeDirectoryPage.jsx, Digital & Celebrations
│       │   ├── profile/                  # ProfileWorkspace.jsx, ProfileAndDocsPages.jsx
│       │   ├── policies/                 # PolicyCenter.jsx, PoliciesPage.jsx
│       │   └── workspace/                # RequestsAndHelpdeskPage.jsx, SettingsPage.jsx, TicketsPage.jsx
│       └── styles/
│           └── hrms.css                  # Complete design system & responsive layouts
└── server/                               # Backend API + Database Layer (Node + Express)
    ├── index.js                          # Express server bootstrap & global error handler
    ├── .env.example                      # Environment config template (PORT, AUTH_SECRET, DATABASE_URL)
    ├── middleware/
    │   └── requireAuth.js                # Bearer token verification & requireAdmin RBAC
    ├── utils/
    │   └── auth.js                       # scrypt password hashing & HMAC-SHA256 tokens
    ├── routes/                           # Domain-separated REST routers
    │   ├── index.js
    │   ├── routeHelpers.js
    │   ├── authRoutes.js                 # /health, /auth/login, /me, /password
    │   ├── workforceRoutes.js            # /bootstrap, /employees, /profile, /attendance/*
    │   ├── requestsRoutes.js             # /leaves/*, /hr-requests/*, /reimbursements/*
    │   └── governanceRoutes.js           # /announcements, /policies/*, /notifications/*, /settings/*
    └── db/                               # Database drivers, schemas & domain repositories
        ├── pool.js                       # Auto-selects SQLite (default) or PostgreSQL (DATABASE_URL)
        ├── initCli.js                    # Prepares the database from the command line
        ├── mappers.js                    # SQL row-to-domain mappers
        ├── companyDefaults.js            # What a new company starts with (no people)
        ├── schema.sql                    # PostgreSQL / Supabase schema
        ├── sqliteSchema.sql              # Local SQLite schema
        ├── drivers/
        │   ├── sqliteDriver.js           # Node built-in node:sqlite driver (server/data/hrms.db)
        │   └── postgresDriver.js         # node-postgres (pg) SSL-aware driver
        └── repositories/
            ├── index.js                  # Composed HRMS data store
            ├── portalRepo.js             # Start data of the app for the signed-in person
            ├── authRepo.js               # Login and password updates
            ├── workforceRepo.js          # Employees, profiles, punch & regularizations
            ├── requestsRepo.js           # Leaves (transactional), HR tickets & reimbursements
            └── governanceRepo.js         # Announcements, policies, notifications & settings
```
