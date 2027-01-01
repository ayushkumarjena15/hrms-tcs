import React, { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';

/** Edit the name, shift, cities and office of a company. */
export default function CompanyProfileForm({ company, onUpdateCompany }) {
  const [companyDraft, setCompanyDraft] = useState({
    name: company.name || '',
    shortName: company.shortName || '',
    legalName: company.legalName || company.name || '',
    shift: company.shift || '',
    location: company.location || '',
    officeAddress: company.officeAddress || '',
    tagline: company.tagline || '',
    website: company.website || '',
  });

  useEffect(() => {
    setCompanyDraft({
      name: company.name || '',
      shortName: company.shortName || '',
      legalName: company.legalName || company.name || '',
      shift: company.shift || '',
      location: company.location || '',
      officeAddress: company.officeAddress || '',
      tagline: company.tagline || '',
      website: company.website || '',
    });
  }, [company.id, company.name, company.shortName, company.legalName, company.shift, company.location, company.officeAddress, company.tagline, company.website]);

  const handleSaveCompanyProfile = async (e) => {
    e.preventDefault();
    if (!company.id) return;
    await onUpdateCompany(company.id, companyDraft);
  };

  return (
    <div className="hrms-card">
      <div className="card-head">
        <h3><Building2 size={16} className="txt-blue" /> Edit Company Profile, Shift &amp; Settings</h3>
        <span className="pill-blue-soft">{company.code || company.id}</span>
      </div>
      <form className="inline-admin-form" onSubmit={handleSaveCompanyProfile}>
        <div className="form-3col">
          <label>
            Company Name
            <input
              type="text"
              value={companyDraft.name}
              onChange={(e) => setCompanyDraft((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </label>
          <label>
            Short Display Name
            <input
              type="text"
              value={companyDraft.shortName}
              onChange={(e) => setCompanyDraft((p) => ({ ...p, shortName: e.target.value }))}
              required
            />
          </label>
          <label>
            Standard Shift Timings
            <input
              type="text"
              value={companyDraft.shift}
              onChange={(e) => setCompanyDraft((p) => ({ ...p, shift: e.target.value }))}
            />
          </label>
          <label>
            Cities / Locations
            <input
              type="text"
              value={companyDraft.location}
              onChange={(e) => setCompanyDraft((p) => ({ ...p, location: e.target.value }))}
            />
          </label>
          <label>
            Office Address
            <input
              type="text"
              value={companyDraft.officeAddress}
              onChange={(e) => setCompanyDraft((p) => ({ ...p, officeAddress: e.target.value }))}
            />
          </label>
          <label>
            Portal Website / Policy URL
            <input
              type="text"
              value={companyDraft.website}
              onChange={(e) => setCompanyDraft((p) => ({ ...p, website: e.target.value }))}
            />
          </label>
        </div>
        <label>
          Company Tagline
          <input
            type="text"
            value={companyDraft.tagline}
            onChange={(e) => setCompanyDraft((p) => ({ ...p, tagline: e.target.value }))}
          />
        </label>
        <div className="inline-form-actions">
          <button type="submit" className="btn-primary btn-xs-pad">
            <Save size={13} /> Save {companyDraft.shortName || 'Company'} Settings
          </button>
        </div>
      </form>
    </div>
  );
}
