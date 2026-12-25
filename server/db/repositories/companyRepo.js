import { httpError } from '../../utils/httpError.js';
import { mapCompanyRow } from '../mappers.js';
import { DEFAULT_LEAVE_BALANCES } from '../companyDefaults.js';
import { addCompanyDefaults } from './portalRepo.js';

function cleanCode(value, fallbackName) {
  const raw = String(value || fallbackName || 'CMP')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 10);
  return raw || 'CMP';
}

function slugCompanyId(code) {
  return `cmp-${String(code).toLowerCase()}`;
}

export async function resolveActiveCompanyForDriver(driver, user, requestedCompanyId) {
  const rows = await driver.all(
    "SELECT * FROM companies ORDER BY CASE WHEN id = 'cmp-trusent' THEN 0 ELSE 1 END, created_at ASC, id ASC"
  );
  const allCompanies = rows.map(mapCompanyRow);
  const requested = typeof requestedCompanyId === 'string' ? requestedCompanyId.trim() : '';

  if (user.role === 'super_admin') {
    if (requested) {
      const match = allCompanies.find((c) => c.id === requested);
      if (!match) throw httpError(404, 'Selected company not found.');
      return {
        activeCompany: match,
        activeCompanyId: match.id,
        companies: allCompanies,
      };
    }
    const preferred =
      (user.companyId && allCompanies.find((c) => c.id === user.companyId)) ||
      allCompanies.find((c) => c.id === 'cmp-trusent') ||
      allCompanies[0] ||
      null;
    return {
      activeCompany: preferred,
      activeCompanyId: preferred?.id || 'cmp-trusent',
      companies: allCompanies,
    };
  }

  const userCompanyId = user.companyId || 'cmp-trusent';
  if (requested && requested !== userCompanyId) {
    throw httpError(403, 'Only a Super Admin can switch or manage multiple companies.');
  }

  const singleCompany = allCompanies.find((c) => c.id === userCompanyId) || allCompanies[0] || null;
  return {
    activeCompany: singleCompany,
    activeCompanyId: singleCompany?.id || userCompanyId,
    companies: singleCompany ? [singleCompany] : [],
  };
}

export async function attachCompanyStats(driver, companies) {
  const [empCounts, pendingLeaves, pendingHr] = await Promise.all([
    driver.all('SELECT company_id, COUNT(*) AS count FROM employees GROUP BY company_id'),
    driver.all("SELECT company_id, COUNT(*) AS count FROM leave_requests WHERE status = 'Pending' GROUP BY company_id"),
    driver.all("SELECT company_id, COUNT(*) AS count FROM hr_requests WHERE status != 'Resolved' GROUP BY company_id"),
  ]);

  const toMap = (rows) => new Map(rows.map((r) => [r.company_id, Number(r.count || 0)]));
  const empMap = toMap(empCounts);
  const leaveMap = toMap(pendingLeaves);
  const hrMap = toMap(pendingHr);

  return companies.map((c) => ({
    ...c,
    employeeCount: empMap.get(c.id) || 0,
    pendingLeavesCount: leaveMap.get(c.id) || 0,
    openTicketsCount: hrMap.get(c.id) || 0,
  }));
}

export function createCompanyRepository(driver) {
  async function resolveActiveCompany(user, requestedCompanyId) {
    return resolveActiveCompanyForDriver(driver, user, requestedCompanyId);
  }

  async function listCompaniesWithStats(user) {
    const { companies } = await resolveActiveCompany(user, '');
    if (user.role !== 'super_admin') {
      return companies;
    }
    return attachCompanyStats(driver, companies);
  }

  async function createCompany(payload) {
    const name = String(payload?.name || '').trim();
    if (!name) throw httpError(400, 'Company name is required.');

    const code = cleanCode(payload.code, name);
    const baseId = slugCompanyId(code);
    const existing = await driver.all('SELECT id, code FROM companies');
    if (existing.some((c) => c.code.toUpperCase() === code)) {
      throw httpError(409, `A company with code "${code}" already exists.`);
    }
    let id = baseId;
    let suffix = 2;
    while (existing.some((c) => c.id === id)) {
      id = `${baseId}-${suffix++}`;
    }

    const legalName = String(payload.legalName || name).trim();
    const shortName = String(payload.shortName || name.split(/\s+/)[0] || code).trim();
    const shift = String(payload.shift || 'General Shift (10:00 AM – 06:00 PM)').trim();
    const location = String(payload.location || 'Bengaluru · Gurugram').trim();
    const officeAddress = String(payload.officeAddress || `${shortName} Corporate Office, ${location}`).trim();
    const tagline = String(payload.tagline || `${shortName} Enterprise People & Workforce Platform`).trim();
    const website = String(payload.website || `https://${shortName.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com/hrms`).trim();

    await driver.tx(async (runner) => {
      await runner.run(
        `INSERT INTO companies (id, code, name, legal_name, short_name, tagline, shift, website, office_address, location, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [id, code, name, legalName, shortName, tagline, shift, website, officeAddress, location, true]
      );

      await addCompanyDefaults(runner, id);

      for (const bal of DEFAULT_LEAVE_BALANCES) {
        await runner.run(
          `INSERT INTO leave_balances (id, company_id, type, code, used, total, carry_forward, lapsed, color)
           VALUES ($1, $2, $3, $4, 0, $5, 0, 0, $6)`,
          [`${id}-${bal.id}`, id, bal.type, bal.code, bal.total, bal.color]
        );
      }

      await runner.run(
        `INSERT INTO announcements (id, company_id, title, tag, body, notice_date)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          `${id}-ann-1`,
          id,
          `Welcome to ${shortName} HRMS Workspace`,
          'Company Notice',
          `${name} workspace initialized. HR Admin can add employees, configure attendance policies, and publish notices here.`,
          new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        ]
      );

      await runner.run(
        `INSERT INTO policies (id, company_id, title, category, icon_key, is_new, updated_label, summary, pdf_name, points, acknowledged_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          `${id}-pol-1`,
          id,
          'Workplace Code of Conduct',
          'Conduct',
          'conduct',
          true,
          new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          `Core workplace safety, integrity, and IT conduct policy for ${name}.`,
          `${shortName}_Code_of_Conduct.pdf`,
          JSON.stringify([
            'Maintain ethical conduct and respect across all teams.',
            'Protect company data, credentials, and office assets.',
          ]),
          JSON.stringify([]),
        ]
      );
    });

    const row = await driver.get('SELECT * FROM companies WHERE id = $1', [id]);
    return { ...mapCompanyRow(row), employeeCount: 0, pendingLeavesCount: 0, openTicketsCount: 0 };
  }

  async function updateCompany(id, patch) {
    const existing = await driver.get('SELECT * FROM companies WHERE id = $1', [id]);
    if (!existing) throw httpError(404, 'Company not found.');
    const cur = mapCompanyRow(existing);
    const next = {
      name: String(patch.name ?? cur.name).trim() || cur.name,
      legalName: String(patch.legalName ?? cur.legalName).trim() || cur.legalName,
      shortName: String(patch.shortName ?? cur.shortName).trim() || cur.shortName,
      tagline: String(patch.tagline ?? cur.tagline).trim(),
      shift: String(patch.shift ?? cur.shift).trim(),
      website: String(patch.website ?? cur.website).trim(),
      officeAddress: String(patch.officeAddress ?? cur.officeAddress).trim(),
      location: String(patch.location ?? cur.location).trim(),
      isActive: patch.isActive !== undefined ? Boolean(patch.isActive) : cur.isActive,
    };

    await driver.run(
      `UPDATE companies SET
         name = $1, legal_name = $2, short_name = $3, tagline = $4, shift = $5,
         website = $6, office_address = $7, location = $8, is_active = $9
       WHERE id = $10`,
      [
        next.name,
        next.legalName,
        next.shortName,
        next.tagline,
        next.shift,
        next.website,
        next.officeAddress,
        next.location,
        next.isActive,
        id,
      ]
    );
    return mapCompanyRow(await driver.get('SELECT * FROM companies WHERE id = $1', [id]));
  }

  return {
    resolveActiveCompany,
    listCompaniesWithStats,
    createCompany,
    updateCompany,
  };
}
