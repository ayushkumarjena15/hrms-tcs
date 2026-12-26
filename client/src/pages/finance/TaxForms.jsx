import React, { useState } from 'react';
import { Eye, Upload } from 'lucide-react';
import { REGIME_NAMES, taxYearDates, taxYearLabel } from '../../utils/payrollTax';
import { CLAIMS, TAX_FORMS, claimForYear, formNumber, sectionName } from '../../utils/payrollClaims';
import { PROOF_TYPES, readProof } from '../../utils/pictures';
import PayrollFileViewer from './PayrollFileViewer';
import { RegimeTable } from './RegimeComparison';
import { rupees } from '../../utils/money';
import { Details, SheetHeader } from './PayrollSheets';

const SECTIONS = {
  monthlyRent: '10(13A)', ltaSpent: '10(5)', ppf: '80C', elss: '80C', lifeInsurance: '80C', tuitionFees: '80C',
  homeLoanPrincipal: '80C', sec80C: '80C', nps: '80CCD(1B)', healthSelf: '80D', healthParents: '80D',
  homeLoanInterest: '24(b)', educationLoan: '80E',
};
const QUARTERS = [['April to June', [4, 5, 6]], ['July to September', [7, 8, 9]], ['October to December', [10, 11, 12]], ['January to March', [1, 2, 3]]];

const dayOf = (time) => new Date(time).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const Given = ({ label, value }) => <small>{label}: {value || 'Not entered'}</small>;

/** Form 124 (before: 12BB), filled in from the tax declaration. */
function ClaimsForm({ result, employee, declaration, taxYear }) {
  const claims = CLAIMS.map((c) => ({ ...c, amount: claimForYear(declaration, c.key, result.monthsEmployed) })).filter((c) => c.amount > 0);
  return (
    <>
      {result.regime === 'new' && <p className="pay-foot">The new regime is chosen, so these claims do not lower the tax.</p>}
      <div className="table-scroll-wrap">
        <table className="pay-table pay-table-words">
          <thead><tr><th>Claim</th><th>Details</th><th>Amount for the year</th><th>Evidence</th></tr></thead>
          <tbody>
            {claims.length === 0 && <tr><td colSpan="4">No claims in the tax declaration.</td></tr>}
            {claims.map((c) => (
              <tr key={c.key}>
                <td><strong>{c.label}</strong></td>
                <td>
                  {c.key === 'monthlyRent' ? (
                    <>
                      <Given label="Landlord" value={declaration.landlordName} />
                      <Given label="Address" value={declaration.landlordAddress} />
                      <Given label="PAN" value={declaration.landlordPan} />
                      {taxYear >= 2026 && <Given label="Relationship" value={declaration.landlordRelation} />}
                    </>
                  ) : c.key === 'homeLoanInterest' ? (
                    <>
                      <Given label="Lender" value={declaration.lenderName} />
                      <Given label="PAN" value={declaration.lenderPan} />
                    </>
                  ) : (
                    sectionName(SECTIONS[c.key], taxYear)
                  )}
                </td>
                <td>{rupees(c.amount)}</td>
                <td>{c.proof}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h4>Verification</h4>
      <p className="pay-foot">
        {declaration.signedAt
          ? `I, ${declaration.signedBy}, certify that the information above is complete and correct. Signed in the HR portal on ${dayOf(declaration.signedAt)}.`
          : `Not signed yet. ${employee.name} signs it by saving the tax declaration.`}
      </p>
    </>
  );
}

/** Form 122 (before: 12B), from the previous employer part of the tax declaration. */
function PreviousEmployerForm({ declaration }) {
  const previous = declaration.previousEmployer || {};
  if (!declaration.hasPreviousEmployer) {
    return <p className="pay-foot">No previous employer in this tax year. If there was one, add it in Tax Declaration.</p>;
  }
  return (
    <Details
      items={[
        ['Previous employer', previous.name || 'Not entered'],
        ['Gross salary', rupees(previous.gross)],
        ['Tax deducted (TDS)', rupees(previous.tds)],
        ['Employee PF', rupees(previous.pf)],
        ['Professional tax', rupees(previous.professionalTax)],
        ['Exempt allowances', rupees(previous.exemptions)],
      ]}
    />
  );
}

/** Form 130 (before: 16). The real certificate comes from the tax department, so HR adds that file here. */
function Certificate({ result, employee, taxYear, certificate, canManage, onUpload, onShowToast }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const paid = result.months.filter((m) => m.employed && !m.projected);
  const rows = QUARTERS.map(([label, months]) => {
    const inQuarter = paid.filter((m) => months.includes(m.month));
    return [label, inQuarter.reduce((t, m) => t + m.gross, 0), inQuarter.reduce((t, m) => t + m.tds, 0)];
  });
  const pick = async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await onUpload({ fileName: file.name, file: await readProof(file) });
    } catch (err) {
      onShowToast(err.message, 'info');
    }
    setBusy(false);
  };
  return (
    <>
      <div className="pay-notice pay-certificate">
        <div>
          <strong>{certificate ? `Certificate added on ${dayOf(certificate.decidedAt)}` : 'The certificate is not here yet'}</strong>
          <p>
            {certificate
              ? certificate.fileName
              : `HR downloads the signed certificate from the tax department’s TRACES site and adds it here by 15 June ${taxYear + 1}.`}
          </p>
        </div>
        {certificate && <button type="button" className="btn-primary" onClick={() => setOpen(true)}><Eye size={15} /> Open certificate</button>}
        {canManage && (
          <label className={`btn-outline pay-file-button ${busy ? 'is-busy' : ''}`}>
            <Upload size={15} /> {certificate ? 'Replace file' : 'Add certificate'}
            <input type="file" accept={PROOF_TYPES} disabled={busy} onChange={pick} />
          </label>
        )}
      </div>
      <h4>Salary and tax by quarter, to date</h4>
      <p className="pay-foot">Compare these payroll figures with the certificate.</p>
      <div className="table-scroll-wrap">
        <table className="pay-table">
          <thead><tr><th>Quarter</th><th>Salary</th><th>Tax deducted</th></tr></thead>
          <tbody>
            {rows.map(([label, gross, tds]) => <tr key={label}><td>{label}</td><td>{rupees(gross)}</td><td>{rupees(tds)}</td></tr>)}
            <tr className="pay-total"><td>Total to date</td><td>{rupees(rows.reduce((t, r) => t + r[1], 0))}</td><td>{rupees(rows.reduce((t, r) => t + r[2], 0))}</td></tr>
          </tbody>
        </table>
      </div>
      <h4>Income and tax for the full year</h4>
      <RegimeTable result={result} taxYear={taxYear} only={result.regime} />
      {open && (
        <PayrollFileViewer title={`Form ${formNumber('certificate', taxYear)} · ${employee.name}`} employeeId={employee.id} taxYear={taxYear} claim="certificate" onClose={() => setOpen(false)} />
      )}
    </>
  );
}

const VIEWS = { claims: ClaimsForm, previous: PreviousEmployerForm, certificate: Certificate };

export default function TaxForms(props) {
  const { result, employee, activeCompany, declaration, taxYear } = props;
  const [form, setForm] = useState('claims');
  const View = VIEWS[form];
  const number = formNumber(form, taxYear);
  return (
    <>
      <div className="pay-row">
        {Object.keys(VIEWS).map((id) => (
          <button key={id} type="button" className={form === id ? 'btn-primary' : 'btn-outline'} aria-pressed={form === id} onClick={() => setForm(id)}>
            Form {formNumber(id, taxYear)}
          </button>
        ))}
      </div>
      <div className="hrms-card">
        <div className="pay-sheet">
          <SheetHeader title={`Form ${number}`} subtitle={TAX_FORMS.find((f) => f.id === form).title} activeCompany={activeCompany} />
          <Details
            items={[
              ['Employee', `${employee.name} (${employee.id})`],
              ['PAN', declaration.pan || employee.pan || 'Not entered'],
              [taxYear >= 2026 ? 'Tax year' : 'Financial year', taxYearDates(taxYear)],
              ['Tax regime', REGIME_NAMES[result.regime]],
            ]}
          />
          <View {...props} />
        </div>
        <p className="pay-foot">These pages show the details for Form {number}. They are not the official form and cannot be filed.</p>
      </div>
      <div className="hrms-card">
        <h3>All payroll tax forms</h3>
        <p className="pay-foot">The numbers changed on 1 April 2026. {taxYearLabel(taxYear)} uses the {taxYear >= 2026 ? 'new' : 'old'} numbers.</p>
        <div className="table-scroll-wrap">
          <table className="pay-table pay-table-words">
            <thead><tr><th>New form</th><th>Old form</th><th>What it is for</th><th>From and to</th><th>When</th></tr></thead>
            <tbody>
              {TAX_FORMS.map((f) => <tr key={f.id}><td><strong>{f.now}</strong></td><td>{f.before}</td><td>{f.title}</td><td>{f.from}</td><td>{f.when}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
