# HRMS Portal — Full-Stack (React + Express + SQLite / PostgreSQL)

Interactive HRMS employee & HR workspace built with **React (Vite)** in `client/` and a modular **Node.js + Express** backend in `server/` that automatically persists all data in a **local SQLite database (`server/data/hrms.db`)** right out of the box, with seamless optional **PostgreSQL / Supabase** support via `DATABASE_URL`.

## 1. Quick Start

```powershell
# Install dependencies (client + server)
npm.cmd run install:all

# Start Express API (:5000) + React Vite client (:5173) together
npm.cmd run dev
```

### Demo Login Accounts
- **Employee (`EMP1001`)**: `ayush.jena@company.com` · Password: `password123` (or `EMP1002` `siddharth.roy@company.com` / `password123`)
- **HR Admin (`ADMIN`)**: `admin@company.com` · Password: `admin123`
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
