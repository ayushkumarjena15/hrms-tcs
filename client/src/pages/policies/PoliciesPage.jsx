import React, { useState } from 'react';
import { Plus, Search, Megaphone } from 'lucide-react';
import { CompanyPoliciesCard } from './PolicyCenter';
import { isAdminRole } from '../../data/demoAccounts';
import { COMPANY } from '../../data/mockHrmsData';

export function PoliciesView({
  personaKey,
  currentEmployeeId = 'EMP1001',
  employees = [],
  policies = [],
  onOpenPolicy,
  onToggleAcknowledgePolicy,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
  onOpenPostAnnouncement,
}) {
  const [catFilter, setCatFilter] = useState('All');
  const [query, setQuery] = useState('');
  const categories = ['All', 'Safety', 'Conduct', 'Leave', 'IT'];

  const filtered = policies.filter((p) => {
    const matchCat = catFilter === 'All' || p.category === catFilter;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>{isAdminRole(personaKey) ? 'Company Policies & Announcements' : 'Company Policies'}</h2>
          <p>Official workplace guidelines, view-only PDFs, and acknowledgment compliance for {COMPANY.name}.</p>
        </div>
        <div className="module-actions-row">
          {isAdminRole(personaKey) && onOpenPostAnnouncement && (
            <button type="button" className="btn-outline" onClick={onOpenPostAnnouncement}>
              <Megaphone size={15} /> Post Announcement
            </button>
          )}
          {isAdminRole(personaKey) && onOpenAddPolicy && (
            <button type="button" className="btn-primary" onClick={onOpenAddPolicy}>
              <Plus size={15} /> Add Policy
            </button>
          )}
        </div>
      </div>

      <div className="hrms-card org-toolbar-card">
        <div className="tab-pills">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={catFilter === c ? 'active' : ''}
              onClick={() => setCatFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="org-search-wrap">
          <Search size={14} className="org-search-ico" />
          <input
            type="text"
            placeholder="Search policies..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <CompanyPoliciesCard
        policies={filtered}
        personaKey={personaKey}
        currentEmployeeId={currentEmployeeId}
        totalEmployeesCount={employees.length}
        onOpenPolicy={onOpenPolicy}
        onToggleAcknowledge={onToggleAcknowledgePolicy}
        onOpenAddPolicy={onOpenAddPolicy}
        onEditPolicy={onEditPolicy}
        onDeletePolicy={onDeletePolicy}
        onOpenAckList={onOpenAckList}
        onQuickUploadPdf={onQuickUploadPdf}
        onViewAll={() => setCatFilter('All')}
        limit={null}
      />
    </div>
  );
}
