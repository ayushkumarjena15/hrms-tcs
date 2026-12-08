import {
  SEED_USERS,
  SEED_EMPLOYEES,
  SEED_PUNCH_STATE,
  SEED_LEAVE_BALANCES,
  SEED_LEAVE_REQUESTS,
  SEED_HR_REQUESTS,
  SEED_REIMBURSEMENTS,
  SEED_ANNOUNCEMENTS,
  SEED_POLICIES,
  SEED_NOTIFICATIONS,
} from '../seedData.js';
import {
  mapAnnouncementRow,
  mapEmployeeRow,
  mapHrRequestRow,
  mapLeaveBalanceRow,
  mapLeaveRequestRow,
  mapNotificationRow,
  mapPolicyRow,
  mapPunchStateRow,
  mapRegularizationRow,
  mapReimbursementRow,
  parseJsonSafe,
} from '../mappers.js';
import { hashPassword } from '../../utils/auth.js';

export function createSeedRepository(driver) {
  async function seedWithRunner(runner) {
    const baseMs = Date.now() - 60000;

    const userCount = Number((await runner.get('SELECT COUNT(*) AS count FROM users'))?.count || 0);
    if (userCount === 0) {
      for (const u of SEED_USERS) {
        await runner.run(
          `INSERT INTO users (id, employee_id, email, name, role, designation, department, password_hash, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            u.id,
            u.employeeId,
            u.email.toLowerCase(),
            u.name,
            u.role,
            u.designation,
            u.department,
            hashPassword(u.password),
            true,
          ]
        );
      }
    }

    const empCount = Number((await runner.get('SELECT COUNT(*) AS count FROM employees'))?.count || 0);
    if (empCount === 0) {
      for (const emp of SEED_EMPLOYEES) {
        await runner.run(
          `INSERT INTO employees (id, name, designation, department, location, email, status, check_in, salary_monthly)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            emp.id,
            emp.name,
            emp.designation,
            emp.department,
            emp.location,
            emp.email,
            emp.status,
            emp.checkIn,
            emp.salaryMonthly,
          ]
        );
      }
    }

    await runner.run(
      `INSERT INTO employee_profiles (persona_key, employee_id, profile_data)
       VALUES ('employee', 'EMP1001', '{}')
       ON CONFLICT (persona_key) DO NOTHING`
    );
    await runner.run(
      `INSERT INTO employee_profiles (persona_key, employee_id, profile_data)
       VALUES ('admin', 'EMP1001', '{}')
       ON CONFLICT (persona_key) DO NOTHING`
    );

    await runner.run(
      `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (employee_id) DO NOTHING`,
      [
        SEED_PUNCH_STATE.employeeId,
        SEED_PUNCH_STATE.isCheckedIn,
        SEED_PUNCH_STATE.checkInTime,
        SEED_PUNCH_STATE.checkOutTime,
        SEED_PUNCH_STATE.totalHours,
        SEED_PUNCH_STATE.lastPunchOut,
      ]
    );

    const balCount = Number((await runner.get('SELECT COUNT(*) AS count FROM leave_balances'))?.count || 0);
    if (balCount === 0) {
      for (const bal of SEED_LEAVE_BALANCES) {
        await runner.run(
          `INSERT INTO leave_balances (id, type, code, used, total, color)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO NOTHING`,
          [bal.id, bal.type, bal.code, bal.used, bal.total, bal.color]
        );
      }
    }

    const lrCount = Number((await runner.get('SELECT COUNT(*) AS count FROM leave_requests'))?.count || 0);
    if (lrCount === 0) {
      for (let i = 0; i < SEED_LEAVE_REQUESTS.length; i += 1) {
        const req = SEED_LEAVE_REQUESTS[i];
        const ts = new Date(baseMs + (SEED_LEAVE_REQUESTS.length - i) * 1000).toISOString();
        await runner.run(
          `INSERT INTO leave_requests (id, employee, type, from_date, to_date, days, reason, status, applied_on, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO NOTHING`,
          [req.id, req.employee, req.type, req.from, req.to, req.days, req.reason, req.status, req.appliedOn, ts]
        );
      }
    }

    const hrCount = Number((await runner.get('SELECT COUNT(*) AS count FROM hr_requests'))?.count || 0);
    if (hrCount === 0) {
      for (let i = 0; i < SEED_HR_REQUESTS.length; i += 1) {
        const req = SEED_HR_REQUESTS[i];
        const ts = new Date(baseMs + (SEED_HR_REQUESTS.length - i) * 1000).toISOString();
        await runner.run(
          `INSERT INTO hr_requests (id, category, subject, priority, status, created_at_label, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [req.id, req.category, req.subject, req.priority, req.status, req.createdAt, ts]
        );
      }
    }

    const rmbCount = Number((await runner.get('SELECT COUNT(*) AS count FROM reimbursements'))?.count || 0);
    if (rmbCount === 0) {
      for (let i = 0; i < SEED_REIMBURSEMENTS.length; i += 1) {
        const item = SEED_REIMBURSEMENTS[i];
        const ts = new Date(baseMs + (SEED_REIMBURSEMENTS.length - i) * 1000).toISOString();
        await runner.run(
          `INSERT INTO reimbursements (id, title, category, amount, expense_date, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [item.id, item.title, item.category, item.amount, item.date, item.status, ts]
        );
      }
    }

    const annCount = Number((await runner.get('SELECT COUNT(*) AS count FROM announcements'))?.count || 0);
    if (annCount === 0) {
      for (let i = 0; i < SEED_ANNOUNCEMENTS.length; i += 1) {
        const ann = SEED_ANNOUNCEMENTS[i];
        const ts = new Date(baseMs + (SEED_ANNOUNCEMENTS.length - i) * 1000).toISOString();
        await runner.run(
          `INSERT INTO announcements (id, title, tag, body, notice_date, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO NOTHING`,
          [ann.id, ann.title, ann.tag, ann.body, ann.date, ts]
        );
      }
    }

    const polCount = Number((await runner.get('SELECT COUNT(*) AS count FROM policies'))?.count || 0);
    if (polCount === 0) {
      for (let i = 0; i < SEED_POLICIES.length; i += 1) {
        const pol = SEED_POLICIES[i];
        const ts = new Date(baseMs + (SEED_POLICIES.length - i) * 1000).toISOString();
        await runner.run(
          `INSERT INTO policies (id, title, category, icon_key, is_new, updated_label, summary, pdf_name, points, acknowledged_by, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (id) DO NOTHING`,
          [
            pol.id,
            pol.title,
            pol.category,
            pol.iconKey,
            Boolean(pol.isNew),
            pol.updated,
            pol.summary,
            pol.pdfName || null,
            JSON.stringify(pol.points || []),
            JSON.stringify(pol.acknowledgedBy || []),
            ts,
          ]
        );
      }
    }

    const notCount = Number((await runner.get('SELECT COUNT(*) AS count FROM notifications'))?.count || 0);
    if (notCount === 0) {
      for (let i = 0; i < SEED_NOTIFICATIONS.length; i += 1) {
        const n = SEED_NOTIFICATIONS[i];
        const ts = new Date(baseMs + (SEED_NOTIFICATIONS.length - i) * 1000).toISOString();
        await runner.run(
          `INSERT INTO notifications (id, title, time_label, unread, created_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING`,
          [n.id, n.title, n.time, Boolean(n.unread), ts]
        );
      }
    }

    const defaultSettings = [
      ['payrollReleased', { released: false }],
      ['wishedIds', { ids: [] }],
      ['taxRegime', { regime: 'New Tax Regime (Default)' }],
      [
        'notificationPrefs',
        { leaveAlerts: true, punchReminder: true, payslipAlerts: true },
      ],
    ];

    for (const [key, val] of defaultSettings) {
      await runner.run(
        `INSERT INTO app_settings (key, value)
         VALUES ($1, $2)
         ON CONFLICT (key) DO NOTHING`,
        [key, JSON.stringify(val)]
      );
    }
  }

  return {
    async seedIfEmpty() {
      await driver.tx(async (tx) => {
        await seedWithRunner(tx);
      });
    },

    async getDbStatus() {
      const meta = await driver.getMeta();
      const [
        userRow,
        empRow,
        regRow,
        lrRow,
        hrRow,
        rmbRow,
        polRow,
        annRow,
      ] = await Promise.all([
        driver.get('SELECT COUNT(*) AS count FROM users'),
        driver.get('SELECT COUNT(*) AS count FROM employees'),
        driver.get('SELECT COUNT(*) AS count FROM attendance_regularizations'),
        driver.get('SELECT COUNT(*) AS count FROM leave_requests'),
        driver.get('SELECT COUNT(*) AS count FROM hr_requests'),
        driver.get('SELECT COUNT(*) AS count FROM reimbursements'),
        driver.get('SELECT COUNT(*) AS count FROM policies'),
        driver.get('SELECT COUNT(*) AS count FROM announcements'),
      ]);

      return {
        configured: true,
        connected: true,
        driver: driver.kind,
        provider: meta.provider,
        host: meta.host,
        version: meta.version,
        counts: {
          users: Number(userRow?.count || 0),
          employees: Number(empRow?.count || 0),
          regularizations: Number(regRow?.count || 0),
          leave_requests: Number(lrRow?.count || 0),
          hr_requests: Number(hrRow?.count || 0),
          reimbursements: Number(rmbRow?.count || 0),
          policies: Number(polRow?.count || 0),
          announcements: Number(annRow?.count || 0),
        },
      };
    },

    async getBootstrap() {
      const [
        empRows,
        profileRows,
        punchRow,
        regRows,
        balRows,
        lrRows,
        hrRows,
        rmbRows,
        annRows,
        polRows,
        notRows,
        settingRows,
      ] = await Promise.all([
        driver.all('SELECT * FROM employees ORDER BY id ASC'),
        driver.all('SELECT persona_key, profile_data FROM employee_profiles'),
        driver.get("SELECT * FROM punch_state WHERE employee_id = 'EMP1001'"),
        driver.all('SELECT * FROM attendance_regularizations ORDER BY created_at DESC'),
        driver.all('SELECT * FROM leave_balances ORDER BY id ASC'),
        driver.all('SELECT * FROM leave_requests ORDER BY created_at DESC'),
        driver.all('SELECT * FROM hr_requests ORDER BY created_at DESC'),
        driver.all('SELECT * FROM reimbursements ORDER BY created_at DESC'),
        driver.all('SELECT * FROM announcements ORDER BY created_at DESC'),
        driver.all('SELECT * FROM policies ORDER BY created_at DESC'),
        driver.all('SELECT * FROM notifications ORDER BY created_at DESC'),
        driver.all('SELECT key, value FROM app_settings'),
      ]);

      const profileOverrides = { employee: {}, admin: {} };
      for (const row of profileRows) {
        profileOverrides[row.persona_key] = parseJsonSafe(row.profile_data, {});
      }

      const settings = {};
      for (const row of settingRows) {
        settings[row.key] = parseJsonSafe(row.value, {});
      }

      return {
        employees: empRows.map(mapEmployeeRow),
        profileOverrides,
        punchState: mapPunchStateRow(punchRow),
        attendanceRegularizations: regRows.map(mapRegularizationRow),
        leaveBalances: balRows.map(mapLeaveBalanceRow),
        leaveRequests: lrRows.map(mapLeaveRequestRow),
        hrRequests: hrRows.map(mapHrRequestRow),
        reimbursements: rmbRows.map(mapReimbursementRow),
        announcements: annRows.map(mapAnnouncementRow),
        policies: polRows.map(mapPolicyRow),
        notifications: notRows.map(mapNotificationRow),
        payrollReleased: Boolean(settings.payrollReleased?.released),
        wishedIds: Array.isArray(settings.wishedIds?.ids) ? settings.wishedIds.ids : [],
        taxRegime: settings.taxRegime?.regime || 'New Tax Regime (Default)',
        notificationPrefs: settings.notificationPrefs || {
          leaveAlerts: true,
          punchReminder: true,
          payslipAlerts: true,
        },
      };
    },

    async resetAndReseed() {
      const tables = [
        'users',
        'employees',
        'employee_profiles',
        'punch_state',
        'punch_logs',
        'attendance_regularizations',
        'leave_balances',
        'leave_requests',
        'hr_requests',
        'reimbursements',
        'announcements',
        'policies',
        'notifications',
        'app_settings',
      ];
      await driver.tx(async (tx) => {
        for (const table of tables) {
          await tx.run(`DELETE FROM ${table}`);
        }
        await seedWithRunner(tx);
      });
      return this.getBootstrap();
    },
  };
}
