import React, { useState } from 'react';
import { Check, Eye, Undo2, Upload } from 'lucide-react';
import DecisionNote from '../../components/common/DecisionNote';
import { CLAIMS, PROOFS_FROM, approvedAmount, claimForYear, proofFor } from '../../utils/payrollClaims';
import { PROOF_TYPES, readProof } from '../../utils/pictures';
import PayrollFileViewer from './PayrollFileViewer';
import { Progress } from './PayBars';
import { ProofStatus } from './ProofStatus';
import { rupees } from '../../utils/money';

/** HR looks at the file, and approves the claim, approves less of it, or sends it back. */
function ReviewForm({ declared, proof, busy, onDecide }) {
  const [amount, setAmount] = useState(String(Math.min(proof.amount, declared)));
  const [note, setNote] = useState('');
  const value = Number(amount);
  return (
    <div className="pay-review" data-untracked>
      <p className="pay-foot">
        Declared {rupees(declared)} · On the proof {rupees(proof.amount)}. Check the name, the dates and the amount.
      </p>
      <div>
        <label>
          Amount to approve
          <input type="number" min="1" max={declared} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <button type="button" className="btn-primary" disabled={busy || !(value > 0 && value <= declared)} onClick={() => onDecide({ status: 'Approved', amount: value })}>
          <Check size={15} /> Approve
        </button>
      </div>
      <div>
        <label>
          Reason for sending it back
          <input type="text" maxLength={300} placeholder="For example: the year is not visible" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="button" className="btn-outline" disabled={busy || !note.trim()} onClick={() => onDecide({ status: 'Rejected', note })}>
          <Undo2 size={15} /> Send back
        </button>
      </div>
    </div>
  );
}

function UploadCell({ claim, proof, declared, busy, onUpload, onError }) {
  const [amount, setAmount] = useState(String(proof?.amount || declared));
  const pick = async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    if (!(Number(amount) > 0)) return onError('Enter the amount shown on the proof first.');
    try {
      await onUpload(claim.key, { amount: Number(amount), fileName: file.name, file: await readProof(file) });
    } catch (err) {
      onError(err.message);
    }
  };
  return (
    <div className="pay-upload" data-untracked>
      <input type="number" min="1" aria-label={`Amount on the proof for ${claim.label}`} value={amount} onChange={(e) => setAmount(e.target.value)} />
      <label className={`btn-outline btn-xs-pad ${busy ? 'is-busy' : ''}`}>
        <Upload size={13} /> {proof ? 'Replace file' : 'Choose file'}
        <input type="file" accept={PROOF_TYPES} disabled={busy} onChange={pick} />
      </label>
    </div>
  );
}

export default function PayrollProofs({ result, employee, declaration, proofs, taxYear, isOwn, canDecide, onUpload, onDecide, onShowToast }) {
  const [opened, setOpened] = useState(null);
  const [busy, setBusy] = useState(false);

  if (taxYear < PROOFS_FROM) return <div className="admin-empty-box">Proofs are collected here from tax year 2026-27.</div>;

  const months = result.monthsEmployed;
  const claims = CLAIMS.map((claim) => ({ ...claim, declared: claimForYear(declaration, claim.key, months) })).filter((c) => c.declared > 0);
  const declaredTotal = claims.reduce((t, c) => t + c.declared, 0);
  const approvedTotal = claims.reduce((t, c) => t + approvedAmount(declaration, proofs, c.key, months), 0);
  const { extraTax, tdsPerMonth, tdsAsDeclared } = result.unapproved;
  const january = taxYear + 1;
  const showError = (message) => onShowToast(message, 'info');

  const run = async (work) => {
    setBusy(true);
    const done = await work();
    setBusy(false);
    return done;
  };

  if (claims.length === 0) {
    return <div className="admin-empty-box">No claims yet. Add rent, savings, insurance or loans in Tax Declaration first.</div>;
  }

  return (
    <>
      <div className="two-col-grid">
        <section className="hrms-card pay-hero">
          <span>Extra tax if nothing more is approved</span>
          <strong>{rupees(Math.max(0, extraTax))}</strong>
          <p>
            {result.regime === 'new'
              ? 'You are in the new regime, so these claims do not change your tax.'
              : `From January ${january}, TDS would be ${rupees(tdsPerMonth)} a month in place of ${rupees(tdsAsDeclared)}.`}
          </p>
        </section>
        <section className="hrms-card">
          <h3>{rupees(approvedTotal)} of {rupees(declaredTotal)} approved</h3>
          <Progress part={approvedTotal} whole={declaredTotal} label="Claims approved" />
          <p className="pay-foot">
            Add one file for each claim by 15 January {january}. From January, payroll counts approved amounts only. PF and
            professional tax come from payroll and need no proof.
          </p>
        </section>
      </div>

      <div className="hrms-card">
        <div className="table-scroll-wrap">
          <table className="pay-table pay-table-words">
            <thead>
              <tr><th>Claim</th><th>Declared</th><th>Proof</th><th>Status</th>{(isOwn || canDecide) && <th>{isOwn ? 'Amount on proof and file' : 'Decision'}</th>}</tr>
            </thead>
            <tbody>
              {claims.map((claim) => {
                const proof = proofFor(proofs, claim.key);
                const complete = proof?.status === 'Approved' && proof.amount >= claim.declared;
                return (
                  <tr key={claim.key}>
                    <td><strong>{claim.label}</strong><small>{claim.proof}</small></td>
                    <td>{rupees(claim.declared)}</td>
                    <td>
                      {proof ? (
                        <button type="button" className="card-link" onClick={() => setOpened({ ...claim, proof })}><Eye size={13} /> {proof.fileName}</button>
                      ) : '—'}
                      {proof && <small>{proof.status === 'Approved' ? 'Approved' : 'Shows'} {rupees(proof.amount)}</small>}
                    </td>
                    <td>
                      <ProofStatus proof={proof} />
                      {proof?.note && <small className="pay-error">{proof.note}</small>}
                      <DecisionNote item={proof} verb={proof?.status === 'Rejected' ? 'Sent back' : undefined} />
                    </td>
                    {isOwn && (
                      <td>
                        {complete ? 'Done' : (
                          <UploadCell key={proof?.uploadedAt} claim={claim} proof={proof} declared={claim.declared} busy={busy} onError={showError} onUpload={(key, data) => run(() => onUpload(key, data))} />
                        )}
                      </td>
                    )}
                    {!isOwn && canDecide && (
                      <td>
                        {proof ? (
                          <button type="button" className={proof.status === 'Pending' ? 'btn-primary btn-xs-pad' : 'btn-outline btn-xs-pad'} onClick={() => setOpened({ ...claim, proof, review: true })}>
                            {proof.status === 'Pending' ? 'Check' : 'Change'}
                          </button>
                        ) : 'Waiting for employee'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="pay-foot">
          {isOwn && canDecide ? 'Another HR Admin has to check your own proofs. ' : ''}
          PDF of up to 2 MB, or a JPG or PNG picture. Only the employee and HR can open these files.
        </p>
      </div>

      {opened && (
        <PayrollFileViewer title={`${opened.label} · ${employee.name}`} employeeId={employee.id} taxYear={taxYear} claim={opened.key} onClose={() => setOpened(null)}>
          {opened.review && (
            <ReviewForm
              declared={opened.declared}
              proof={opened.proof}
              busy={busy}
              onDecide={async (decision) => {
                const saved = await run(() => onDecide(opened.key, { ...decision, uploadedAt: opened.proof.uploadedAt }));
                if (saved) setOpened(null);
              }}
            />
          )}
        </PayrollFileViewer>
      )}
    </>
  );
}
