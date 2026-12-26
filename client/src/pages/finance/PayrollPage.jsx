import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, BookOpen, Calculator, CalendarRange, ChartColumn, FileCheck2, FileSpreadsheet, FileText, Files, LayoutDashboard,
  ReceiptText, Save, Settings2, SlidersHorizontal,
} from 'lucide-react';
import { hrmsApi } from '../../api/hrmsApi';
import {
  TAX_MONTHS,
  TAX_YEARS,
  computePayroll,
  currentPeriod,
  monthLabel,
  taxYearDates,
  taxYearLabel,
} from '../../utils/payrollTax';
import { DeclarationForm, SalaryForm } from './PayrollForms';
import PayrollHome from './PayrollHome';
import PayrollProofs from './PayrollProofs';
import PayrollReport from './PayrollReport';
import { PayslipSheet, TaxSlipSheet, TransactionsSheet, YearSheet } from './PayrollSheets';
import TaxCalculator from './TaxCalculator';
import TaxForms from './TaxForms';
import TaxRules from './TaxRules';
import { rupees } from '../../utils/money';
import { leaveSafely } from '../../utils/unsavedChanges';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'payslip', label: 'Payslip', icon: FileText },
  { id: 'transactions', label: 'Payslip Transactions', icon: ReceiptText },
  { id: 'year', label: 'April–March', icon: CalendarRange },
  { id: 'calculator', label: 'Tax Calculator', icon: Calculator },
  { id: 'declaration', label: 'Tax Declaration', icon: SlidersHorizontal },
  { id: 'proofs', label: 'Tax Proofs', icon: FileCheck2 },
  { id: 'tax-slip', label: 'Tax Slip', icon: FileSpreadsheet },
  { id: 'forms', label: 'Tax Forms', icon: Files },
  { id: 'rules', label: 'Tax Rules', icon: BookOpen },
  { id: 'salary', label: 'Salary Setup', icon: Settings2, hrOnly: true },
  { id: 'report', label: 'Payroll Report', icon: ChartColumn, hrOnly: true },
];

const EMPTY_DECLARATION = {
  regime: 'new',
  pan: '',
  ageGroup: 'below60',
  hasPreviousEmployer: false,
  previousEmployer: {},
  monthlyRent: 0,
  rentCity: 'Other city',
  parentsSenior: false,
  schoolChildren: 0,
  landlordRelation: 'Not related',
};

function buildSalaryDraft(salary, structure) {
  return {
    joiningDate: '',
    pfBasis: 'ceiling',
    professionalTax: 0,
    professionalTaxFeb: null,
    perquisites: 0,
    employerNps: 0,
    ...salary,
    structure: { ...structure },
    months: { ...salary?.months },
  };
}

/** Without a joining date in the salary setup, the one from the employee record counts. */
function withJoiningDate({ employee, salary, ...data }) {
  const onRecord = /^\d{4}-\d{2}-\d{2}/.exec(employee.joiningDate)?.[0] || '';
  return { ...data, employee, salarySaved: Boolean(salary), salary: { ...salary, joiningDate: salary?.joiningDate || onRecord } };
}

export default function PayrollPage({ initialTab, activeCompany, canManage, canDecide, ownEmployeeId, employees = [], mobileVerified, onShowToast }) {
  const start = useMemo(() => currentPeriod(), []);
  const [tab, setTab] = useState(initialTab || 'overview');
  const [employeeId, setEmployeeId] = useState(canManage ? employees[0]?.id || ownEmployeeId : ownEmployeeId);
  const [taxYear, setTaxYear] = useState(start.taxYear);
  const [period, setPeriod] = useState(start.month);
  const [record, setRecord] = useState(null);
  const [declaration, setDeclaration] = useState(EMPTY_DECLARATION);
  const [salary, setSalary] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (canManage) {
      if (employees.length > 0 && !employees.some((e) => e.id === employeeId)) {
        setEmployeeId(employees[0].id);
      } else if (employees.length === 0 && employeeId !== ownEmployeeId) {
        setEmployeeId(ownEmployeeId);
      }
    } else if (employeeId !== ownEmployeeId) {
      setEmployeeId(ownEmployeeId);
    }
  }, [canManage, employees, employeeId, ownEmployeeId]);

  const applyRecord = (loaded) => {
    const data = withJoiningDate(loaded);
    const { structure } = computePayroll({
      taxYear: data.taxYear,
      period: 4,
      salaryMonthly: data.employee.salaryMonthly,
      salary: data.salary,
    });
    setRecord(data);
    setDeclaration({ ...EMPTY_DECLARATION, ...data.declaration });
    setSalary(buildSalaryDraft(data.salary, structure));
  };

  useEffect(() => {
    let ignore = false;
    setRecord(null);
    setError('');
    hrmsApi
      .getPayroll(employeeId, taxYear)
      .then((data) => !ignore && applyRecord(data))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [employeeId, taxYear]);

  // Sheets use saved data. The forms preview their own unsaved values.
  const saved = useMemo(
    () =>
      record &&
      computePayroll({
        taxYear,
        period,
        salaryMonthly: record.employee.salaryMonthly,
        salary: record.salary,
        declaration: record.declaration || {},
        proofs: record.proofs,
      }),
    [record, taxYear, period]
  );
  const preview = useMemo(
    () => record && salary && computePayroll({ taxYear, period, salary, declaration, proofs: record.proofs }),
    [record, salary, declaration, taxYear, period]
  );

  const save = async (part, data, message) => {
    setSaving(true);
    try {
      const next = withJoiningDate(await hrmsApi.savePayroll(employeeId, taxYear, part, data));
      // Keep unsaved edits in the other form.
      setRecord(next);
      if (part === 'declaration') setDeclaration({ ...EMPTY_DECLARATION, ...next.declaration });
      else setSalary(buildSalaryDraft(next.salary, next.salary.structure));
      onShowToast(message);
    } catch (err) {
      onShowToast(err.message || 'Could not save. Please try again.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const isOwn = employeeId === ownEmployeeId;
  /** Proofs and the certificate. The page keeps the unsaved edits of both forms. */
  const saveFiles = async (request, message) => {
    try {
      setRecord(withJoiningDate(await request));
      onShowToast(message);
      return true;
    } catch (err) {
      onShowToast(err.message || 'Could not save. Please try again.', 'info');
      return false;
    }
  };

  const tabs = TABS.filter((t) => !t.hrOnly || canManage);
  const activeTab = tabs.some((t) => t.id === tab) ? tab : 'overview';
  const sheetProps = record && {
    result: saved,
    employee: record.employee,
    activeCompany,
    declaration: record.declaration || EMPTY_DECLARATION,
    proofs: record.proofs,
    certificate: record.certificate,
    salary: record.salary || {},
    salarySaved: record.salarySaved,
    isOwn,
    onShowToast,
    taxYear,
    periodLabel: monthLabel(taxYear, period),
    mobileVerified,
  };

  return (
    <div className="module-page payroll-page">
      <div className="module-header">
        <div>
          <h2>Payroll &amp; Income Tax</h2>
          <p>Salary, payslips and tax for the year from 1 April to 31 March, in the new and the old regime.</p>
        </div>
      </div>

      <div className="hrms-card pay-filters">
        {canManage && (
          <label>
            Employee
            <select value={employeeId} onChange={({ target }) => { const { value } = target; leaveSafely(() => setEmployeeId(value)); }}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name} ({e.id})</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Tax year
          <select value={taxYear} onChange={({ target }) => { const { value } = target; leaveSafely(() => setTaxYear(Number(value))); }}>
            {TAX_YEARS.map((y) => (
              <option key={y} value={y}>{taxYearDates(y)}</option>
            ))}
          </select>
        </label>
        <label>
          Month
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
            {TAX_MONTHS.map((m) => (
              <option key={m} value={m}>{monthLabel(taxYear, m)}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="subtab-bar" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={activeTab === id ? 'subtab-btn active' : 'subtab-btn'}
            onClick={() => setTab(id)}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="auth-error-banner" role="alert">
          <AlertCircle size={15} /> <span>{error}</span>
        </div>
      )}
      {!record && !error && activeTab !== 'report' && <div className="admin-empty-box">Loading payroll...</div>}

      {record && !record.declaration && !['declaration', 'report', 'rules'].includes(activeTab) && (
        <div className="pay-notice">
          <AlertCircle size={18} />
          <div>
            <strong>Tax regime not chosen for {taxYearLabel(taxYear)}</strong>
            <p>The new regime is used until a choice is saved. Any previous employer income also needs adding.</p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setTab('declaration')}>Choose regime</button>
        </div>
      )}
      {record && canManage && !record.salarySaved && !['salary', 'report', 'rules'].includes(activeTab) && (
        <div className="pay-notice">
          <AlertCircle size={18} />
          <div>
            <strong>Salary breakup not set</strong>
            <p>
              Estimated from the monthly salary of {rupees(record.employee.salaryMonthly)}: Basic 50%, HRA 40% of Basic, the
              rest as allowances.
            </p>
          </div>
          <button type="button" className="btn-outline" onClick={() => setTab('salary')}>Set salary</button>
        </div>
      )}

      {record && activeTab === 'overview' && <PayrollHome {...sheetProps} onOpenTab={setTab} />}
      {record && activeTab === 'proofs' && (
        <PayrollProofs
          {...sheetProps}
          isOwn={isOwn}
          canDecide={canDecide}
          onShowToast={onShowToast}
          onUpload={(claim, data) => saveFiles(hrmsApi.savePayrollProof(employeeId, taxYear, claim, data), 'Proof sent to HR.')}
          onDecide={(claim, decision) =>
            saveFiles(
              hrmsApi.decidePayrollProof(employeeId, taxYear, claim, decision),
              decision.status === 'Approved' ? 'Claim approved.' : 'Proof sent back to the employee.'
            )
          }
        />
      )}
      {record && activeTab === 'forms' && (
        <TaxForms
          {...sheetProps}
          canManage={canManage}
          onShowToast={onShowToast}
          onUpload={(data) => saveFiles(hrmsApi.savePayrollCertificate(employeeId, taxYear, data), 'Certificate added.')}
        />
      )}
      {record && activeTab === 'rules' && <TaxRules key={employeeId} {...sheetProps} />}
      {activeTab === 'report' && (
        <PayrollReport
          taxYear={taxYear}
          period={period}
          periodLabel={monthLabel(taxYear, period)}
          onOpenEmployee={(id, nextTab) => leaveSafely(() => {
            setEmployeeId(id);
            setTab(nextTab);
          })}
        />
      )}
      {record && activeTab === 'tax-slip' && <TaxSlipSheet {...sheetProps} />}
      {record && activeTab === 'payslip' && <PayslipSheet {...sheetProps} />}
      {record && activeTab === 'transactions' && (
        <TransactionsSheet
          {...sheetProps}
          onOpenMonth={(month) => {
            setPeriod(month);
            setTab('payslip');
          }}
        />
      )}
      {record && activeTab === 'calculator' && (
        <TaxCalculator
          key={`${employeeId}-${taxYear}`}
          saved={saved}
          salary={record.salary}
          declaration={{ ...EMPTY_DECLARATION, ...record.declaration }}
          taxYear={taxYear}
          period={period}
          onUse={(next) => {
            setDeclaration(next);
            setTab('declaration');
            onShowToast('Check the declaration, then press Sign and save.', 'info');
          }}
        />
      )}
      {record && activeTab === 'year' && <YearSheet {...sheetProps} />}
      {record && activeTab === 'declaration' && (
        <DeclarationForm
          value={declaration}
          onChange={setDeclaration}
          result={preview}
          taxYear={taxYear}
          isOwn={isOwn}
          actions={
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : isOwn ? 'Sign and save' : 'Save declaration'}
            </button>
          }
          onSubmit={() => save('declaration', declaration, isOwn ? 'Tax declaration signed and saved.' : 'Tax declaration saved.')}
        />
      )}
      {record && activeTab === 'salary' && (
        <SalaryForm
          value={salary}
          onChange={setSalary}
          result={preview}
          actions={
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save salary'}
            </button>
          }
          onSubmit={() => save('salary', salary, 'Salary saved.')}
        />
      )}
    </div>
  );
}
