import React from 'react';
import { Printer, Cake, Award } from 'lucide-react';
import { HrmsBadgeIcon, EmployeeAvatar, QrCodeSvg } from '../../components/layout/BrandAssets';
import { COMPANY, HOLIDAYS, CELEBRATIONS } from '../../data/mockHrmsData';

export function DigitalIdView({ persona, onShowToast }) {
  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Digital Employee ID Card</h2>
          <p>Official digital verification card for {COMPANY.legalName}.</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            onShowToast('Preparing Digital ID Card for printing');
            window.print();
          }}
        >
          <Printer size={15} /> Print ID Card
        </button>
      </div>

      <div className="id-showcase-grid">
        <div className="digital-id-shell large">
          <div className="id-top-strip">
            <HrmsBadgeIcon variant="dark" size={34} />
            <div className="id-company">
              <span className="id-comp-name">{COMPANY.name}</span>
              <span className="id-comp-sub">HRMS Portal · Official Employee ID</span>
            </div>
          </div>
          <div className="id-inner-white">
            <div className="id-bio-row">
              <div className="id-photo-stage-wrap">
                <EmployeeAvatar persona={persona} size={108} popOut />
              </div>
              <div className="id-bio-fields">
                <div className="id-emp-name">{persona.name}</div>
                <div className="id-field-lbl">Employee ID</div>
                <div className="id-field-val">{persona.id}</div>
                <div className="id-field-lbl">Designation</div>
                <div className="id-field-val">{persona.designation}</div>
                <div className="id-field-lbl">Department</div>
                <div className="id-field-val">{persona.department}</div>
              </div>
            </div>
            <div className="id-qr-row">
              <QrCodeSvg size={54} code={persona.id} />
              <div className="id-qr-meta">
                <span>Verified Employee Token</span>
                <span className="id-blood">Blood Group: {persona.bloodGroup}</span>
              </div>
            </div>
          </div>
          <div className="id-bottom-valid">Valid Till : {persona.validTill}</div>
        </div>

        <div className="hrms-card">
          <div className="card-head"><h3>Office & Security Details</h3></div>
          <div className="kv-grid">
            <div><span>Work Location</span><strong>{persona.workLocation}</strong></div>
            <div><span>Office Address</span><strong>{COMPANY.officeAddress}</strong></div>
            <div><span>Emergency Contact</span><strong>{persona.phone}</strong></div>
            <div><span>Reporting Manager</span><strong>{persona.reportingManager}</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HolidaysAndCelebrationsView({ mode, onSendWish, wishedIds }) {
  if (mode === 'celebrations') {
    return (
      <div className="module-page">
        <div className="module-header">
          <div>
            <h2>Team Celebrations</h2>
            <p>Celebrate birthdays and work milestones across the workspace.</p>
          </div>
        </div>
        {CELEBRATIONS.length === 0 ? (
          <div className="hrms-card">
            <div className="admin-empty-box">No team celebrations scheduled yet.</div>
          </div>
        ) : (
          <div className="three-col-grid">
            {CELEBRATIONS.map((cel) => {
              const wished = wishedIds.includes(cel.id);
              return (
                <div key={cel.id} className="hrms-card">
                  <div className="cel-top">
                    <span className="cel-badge">
                      {cel.type === 'birthday' ? <Cake size={14} /> : <Award size={14} />}
                      {cel.title}
                    </span>
                    <span className="pill-blue-soft">{cel.when}</span>
                  </div>
                  <h3 style={{ margin: '10px 0 4px' }}>{cel.person}</h3>
                  <p className="muted" style={{ marginBottom: 14 }}>{cel.role}</p>
                  <button
                    type="button"
                    className={wished ? 'btn-outline' : 'btn-primary'}
                    onClick={() => onSendWish(cel)}
                    disabled={wished}
                  >
                    {wished ? 'Wishes Sent 🎉' : 'Send Wishes 🎉'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Holiday Calendar (2026–2027)</h2>
          <p>Mandatory and national holidays for Gurugram & Remote teams.</p>
        </div>
      </div>
      <div className="hrms-card">
        <table className="hrms-table">
          <thead>
            <tr><th>Holiday</th><th>Date</th><th>Month</th><th>Category</th></tr>
          </thead>
          <tbody>
            {HOLIDAYS.length === 0 ? (
              <tr>
                <td colSpan="4">
                  <div className="admin-empty-box">No holidays added to calendar yet.</div>
                </td>
              </tr>
            ) : (
              HOLIDAYS.map((h) => (
                <tr key={h.id}>
                  <td><strong>{h.name}</strong></td>
                  <td>{h.date}</td>
                  <td>{h.month}</td>
                  <td><span className="pill-blue-soft">{h.type}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
