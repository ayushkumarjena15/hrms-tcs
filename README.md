# HRMS Portal — Full-Stack (React + Express + SQLite / PostgreSQL)

Interactive HRMS employee & HR workspace built with **React (Vite)** in `client/` and a modular **Node.js + Express** backend in `server/` that automatically persists all data in a **local SQLite database (`server/data/hrms.db`)** right out of the box, with seamless optional **PostgreSQL / Supabase** support via `DATABASE_URL`.

## 1. Quick Start

```powershell
# Install dependencies (client + server)
npm.cmd run install:all

# Start Express API (:5000) + React Vite client (:5173) together
npm.cmd run dev
```

## Database screen (Super Admin)

Sign in as a Super Admin and open **Database** in the menu. It works on both SQLite and PostgreSQL, so no separate database website or account is needed.

- It asks for your password again and stays open for 30 minutes.
- **Tables**: view, search, sort, add, edit, delete and download the rows of every table. Changes apply to the real data straight away.
- **SQL query**: read-only queries, up to 1,000 rows and 10 seconds each.
- **Activity log**: who opened the database, and every change, query and download. It cannot be edited from the app.
- Saved passwords are never shown. Create logins and reset passwords in Employee Directory.

### Going live with PostgreSQL

1. Create a **new, empty** PostgreSQL database. Give the app its own database user, and do not open the database to the public internet.
2. On the server, create `server/.env` from `server/.env.example`. Set `NODE_ENV=production`, a new `AUTH_SECRET`, `DATABASE_URL`, `CORS_ORIGINS`, and `PGSSL_CA` if your provider supplies a CA certificate. Leave `DEMO_MODE` out.
3. Create the first Super Admin. The temporary password is shown once:
   `npm --prefix server run create-admin -- --name "Full Name" --email name@company.com`
4. Build the site with your API address in `VITE_API_URL`, then `npm run build`. Serve it over HTTPS.
5. HR adds employees in Employee Directory. Each new employee gets a temporary password and must change it at first login. A new password needs at least 10 characters with a capital letter, a small letter, a number and a symbol.

The demo accounts work only when `DEMO_MODE=true`, which `npm run dev` sets up on your own computer. The server refuses to start in production with demo mode, a weak secret, or demo accounts in the database.

### Live database on Supabase

1. In the Supabase dashboard, open Project Settings, then Database, and reset the database password if you do not know it.
2. Run `npm.cmd run connect-supabase` and type that password. It creates the tables and the first Super Admin, and saves the settings in `server/.env.live`. Never share or commit that file.
3. `npm.cmd run dev:live` runs the app on the live database. `npm.cmd run dev` still uses the demo data on this computer. Run one at a time.

The app closes its tables to Supabase's public API, so the publishable key cannot read company data. The app does not use that key.

### Deploying on Vercel

`vercel.json` deploys two services on one domain: `client` (the site, all other paths) and `server` (the API, `/api/...`). The browser calls the API directly, so no service bindings are needed.

1. Create a new, empty PostgreSQL database (for Supabase, see above). In the Vercel project, set the function region close to it.
2. In the Vercel project, open Settings, then Environment Variables. Add `DATABASE_URL` and `AUTH_SECRET` (copy both from `server/.env.live`, or use a new random value of 32+ characters). Add `PGSSL_CA` with the certificate text if your provider has its own CA (not needed for Supabase). Do not add `DEMO_MODE` or `VITE_API_URL`. Give Preview deployments a different database from Production.
3. Create the first Super Admin from your computer, in PowerShell. `DEMO_MODE` must be off here, or sample accounts would be written to the live database:

   ```powershell
   $env:DATABASE_URL = "postgresql://..."
   $env:DEMO_MODE = "false"
   npm.cmd --prefix server run create-admin -- --name "Full Name" --email name@company.com
   Remove-Item Env:DATABASE_URL, Env:DEMO_MODE
   ```

4. Deploy. The API does not start without `DATABASE_URL` and `AUTH_SECRET`, or with demo mode on.
5. The wrong-password limit is counted separately by each running server copy. Add a rate limit for `/api/auth/login` in the Vercel Firewall.

### Lost Super Admin password
`npm.cmd run reset-admin` makes a new temporary password for the app on this computer. `npm.cmd run reset-admin -- --live` does it for the live site.

### Email OTP (mobile number and email in Profile)
Without a mailbox, demo mode shows the code on the screen and sends nothing. To send real emails from Gmail:

1. Turn on 2-Step Verification for the Gmail account, then create an app password at https://myaccount.google.com/apppasswords.
2. Run `npm.cmd run connect-email` and type the address and the app password. It sends a test email and saves the settings in `server/.env`. Add `-- --live` to save them in `server/.env.live`.
3. Restart the app. On Vercel, add `EMAIL_USER` and `EMAIL_PASSWORD` as environment variables.

The code proves that the email works. It does not prove that the mobile number belongs to the person: that needs SMS.

### Demo Login Accounts
In demo mode, the role buttons on the login page and the role menu in the top bar open these accounts in one click, without a password. This works only on the computer that runs the server, and does not exist on a live site.

People log in with their employee code and password. Email is not accepted.

- **Employee**: `EMP1001` · Password: `password123` (or `EMP1002` / `password123`)
- **Manager**: `EMP1006` · Password: `manager123`
- **HR Admin**: `HRADMIN` · Password: `hradmin123`
- **Super Admin**: `SUPERADMIN` · Password: `super123`
- Or click **Create Account** on the login page to register a new employee directly into the database.

To inspect or reset the database via CLI:

```powershell
npm.cmd run db:init
npm.cmd --prefix server run db:init -- --reset
```

## 2. Optional: Connect PostgreSQL

1. Copy `server/.env.example` to `server/.env`.
2. Set `DATABASE_URL=postgresql://user:password@host:5432/hrms_db`.
3. Restart `npm.cmd run dev` — the backend automatically switches to `pg`, executes [`server/db/schema.sql`](server/db/schema.sql), and seeds initial tables.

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
│       │   └── hrmsApi.js                # REST client, Bearer auth & local cache
│       ├── hooks/
│       │   └── useHrmsPortal.js          # Central state, auth session & API actions
│       ├── data/
│       │   ├── demoAccounts.js           # Offline demo users & default state constants
│       │   └── mockHrmsData.js           # Seed constants, payslips, holidays & org data
│       ├── components/
│       │   ├── layout/                   # Sidebar.jsx, Topbar.jsx, BrandAssets.jsx
│       │   ├── dashboard/                # DashboardView.jsx, AdminDashboardView.jsx
│       │   └── modals/                   # SearchAndNotice, Request, FinanceAndDoc, Policy, Admin Modals
│       ├── pages/
│       │   ├── auth/                     # LoginView.jsx
│       │   ├── attendance/               # AttendancePage.jsx (Punch, Logs, Single/Multiple/Interval Reg)
│       │   ├── leaves/                   # LeaveTrackerPage.jsx
│       │   ├── finance/                  # FinancePages.jsx (Payslips, Payroll, Tax, Reimbursements)
│       │   ├── people/                   # OrgChartView.jsx, EmployeeDirectoryPage.jsx, Digital & Celebrations
│       │   ├── profile/                  # ProfileWorkspace.jsx, ProfileAndDocsPages.jsx
│       │   ├── policies/                 # PolicyCenter.jsx, PoliciesPage.jsx
│       │   └── workspace/                # RequestsAndHelpdeskPage.jsx, ReportsAndSettingsPage.jsx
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
    │   ├── authRoutes.js                 # /health, /auth/login, /register, /me, /change-password
    │   ├── workforceRoutes.js            # /bootstrap, /db/reset, /employees, /profile, /attendance/*
    │   ├── requestsRoutes.js             # /leaves/*, /hr-requests/*, /reimbursements/*
    │   └── governanceRoutes.js           # /announcements, /policies/*, /notifications/*, /settings/*
    └── db/                               # Database drivers, schemas, seeds & domain repositories
        ├── pool.js                       # Auto-selects SQLite (default) or PostgreSQL (DATABASE_URL)
        ├── initCli.js                    # DB init & reset CLI utility
        ├── mappers.js                    # SQL row-to-domain mappers
        ├── seedData.js                   # Seed data for users & HRMS tables
        ├── schema.sql                    # PostgreSQL / Supabase schema
        ├── sqliteSchema.sql              # Local SQLite schema
        ├── drivers/
        │   ├── sqliteDriver.js           # Node built-in node:sqlite driver (server/data/hrms.db)
        │   └── postgresDriver.js         # node-postgres (pg) SSL-aware driver
        └── repositories/
            ├── index.js                  # Composed HRMS data store
            ├── seedRepo.js               # Schema seeding, bootstrap, status & reset
            ├── authRepo.js               # Users authentication, registration & password updates
            ├── workforceRepo.js          # Employees, profiles, punch & regularizations
            ├── requestsRepo.js           # Leaves (transactional), HR tickets & reimbursements
            └── governanceRepo.js         # Announcements, policies, notifications & settings
```
