import React, { useMemo, useState } from 'react';
import {
  Network,
  ChevronDown,
  ChevronRight,
  Search,
  MapPin,
  Mail,
  Building2,
  Users,
  ArrowLeft,
  GitBranch,
  UserCheck,
  ChevronsUpDown,
} from 'lucide-react';
import { COMPANY } from '../../data/mockHrmsData';
import { isAdminRole } from '../../data/demoAccounts';
import { EmployeeAvatar } from '../../components/layout/BrandAssets';

const EXECUTIVE_BASE = [
  {
    id: 'EMP0001',
    name: 'Vikramaditya Mehta',
    designation: 'Chief Executive Officer',
    department: 'Executive',
    location: 'Gurugram HQ',
    email: 'vikram.mehta@trusent.com',
    status: 'Present',
    level: 'Executive',
    managerId: null,
    avatarBg: '#e0e7ff',
    avatarColor: '#1e3a8a',
  },
  {
    id: 'EMP0012',
    name: 'Ananya Deshmukh',
    designation: 'VP of Engineering & Delivery',
    department: 'Engineering',
    location: 'Gurugram Office',
    email: 'ananya.d@trusent.com',
    status: 'Present',
    level: 'Department Head',
    managerId: 'EMP0001',
    avatarBg: '#dbeafe',
    avatarColor: '#1d4ed8',
  },
  {
    id: 'EMP0018',
    name: 'Karan Malhotra',
    designation: 'Director of Product & Design',
    department: 'Design',
    location: 'Gurugram Office',
    email: 'karan.m@trusent.com',
    status: 'Present',
    level: 'Department Head',
    managerId: 'EMP0001',
    avatarBg: '#ede9fe',
    avatarColor: '#6d28d9',
  },
  {
    id: 'EMP0015',
    name: 'Priya Nair',
    designation: 'Head of People & HR Ops',
    department: 'HR & Ops',
    location: 'Gurugram Office',
    email: 'priya.nair@trusent.com',
    status: 'Present',
    level: 'Department Head',
    managerId: 'EMP0001',
    avatarBg: '#dcfce7',
    avatarColor: '#15803d',
  },
  {
    id: 'EMP1009',
    name: 'Meera Subramanian',
    designation: 'QA Engineering Lead',
    department: 'Quality Assurance',
    location: 'Remote',
    email: 'meera.s@trusent.com',
    status: 'Present',
    level: 'Manager',
    managerId: 'EMP0012',
    avatarBg: '#e0f2fe',
    avatarColor: '#0369a1',
  },
];

const DEPT_MANAGER_MAP = {
  Engineering: 'EMP1006',
  'Quality Assurance': 'EMP1009',
  Design: 'EMP0018',
  'Design & Product': 'EMP0018',
  'HR & Ops': 'EMP0015',
  'HR & Operations': 'EMP0015',
  Finance: 'EMP0015',
  'Finance & Admin': 'EMP0015',
};

const AVATAR_TONES = [
  { bg: '#dbeafe', color: '#1d4ed8' },
  { bg: '#dcfce7', color: '#15803d' },
  { bg: '#fef3c7', color: '#b45309' },
  { bg: '#ede9fe', color: '#6d28d9' },
  { bg: '#e0f2fe', color: '#0369a1' },
];

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function buildOrgGraph(employees, persona, punchState, activeCompany) {
  const company = activeCompany || COMPANY;
  const empById = new Map();
  const isTrusent = !company.id || company.id === 'cmp-trusent';

  if (isTrusent) {
    EXECUTIVE_BASE.forEach((exec) => {
      empById.set(exec.id, { ...exec, children: [] });
    });

    const explicitOverrides = {
      EMP1006: { managerId: 'EMP0012', level: 'Manager', avatarBg: '#dbeafe', avatarColor: '#1e40af' },
      EMP1001: { managerId: 'EMP1006', level: 'Member', isSelf: true },
      EMP1002: { managerId: 'EMP1006', level: 'Member', avatarBg: '#e0f2fe', avatarColor: '#0369a1' },
      EMP1003: { managerId: 'EMP1009', level: 'Member', avatarBg: '#fef3c7', avatarColor: '#b45309' },
      EMP1004: { managerId: 'EMP0018', level: 'Member', avatarBg: '#ede9fe', avatarColor: '#6d28d9' },
      EMP1005: { managerId: 'EMP0015', level: 'Member', avatarBg: '#dcfce7', avatarColor: '#166534' },
    };

    employees.forEach((emp, idx) => {
      const ov = explicitOverrides[emp.id] || {};
      const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
      const isSelf = emp.id === persona?.id || ov.isSelf;
      const managerId = ov.managerId || emp.reportingManagerId || DEPT_MANAGER_MAP[emp.department] || 'EMP0012';
      const isLeadTitle = /manager|lead|head|director|vp/i.test(emp.designation || '');

      empById.set(emp.id, {
        id: emp.id,
        name: isSelf ? persona.name : emp.name,
        designation: emp.designation,
        department: emp.department,
        location: isSelf ? persona.workLocation : emp.location || 'Gurugram Office',
        email: isSelf ? persona.email : emp.email,
        status: isSelf ? (punchState?.isCheckedIn ? 'Present' : 'Checked Out') : emp.status,
        level: ov.level || (isLeadTitle ? 'Manager' : 'Member'),
        managerId,
        isSelf,
        avatarBg: ov.avatarBg || tone.bg,
        avatarColor: ov.avatarColor || tone.color,
        children: [],
      });
    });
  } else {
    const rootId = company.id || 'company-root';
    empById.set(rootId, {
      id: rootId,
      name: company.name,
      designation: company.tagline || 'Company Leadership',
      department: 'Executive',
      location: company.location || 'Corporate HQ',
      email: company.website || '',
      status: 'Present',
      level: 'Executive',
      managerId: null,
      avatarBg: '#e0e7ff',
      avatarColor: '#1e3a8a',
      children: [],
    });

    const empIds = new Set(employees.map((e) => e.id));
    employees.forEach((emp, idx) => {
      const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
      const isSelf = emp.id === persona?.id;
      const isLeadTitle = /manager|lead|head|director|vp|hr/i.test(emp.designation || '');
      const managerId = emp.reportingManagerId && empIds.has(emp.reportingManagerId) ? emp.reportingManagerId : rootId;

      empById.set(emp.id, {
        id: emp.id,
        name: isSelf ? persona.name : emp.name,
        designation: emp.designation,
        department: emp.department,
        location: emp.location || company.location || 'Corporate Office',
        email: emp.email,
        status: isSelf ? (punchState?.isCheckedIn ? 'Present' : 'Checked Out') : emp.status,
        level: isLeadTitle ? 'Manager' : 'Member',
        managerId,
        isSelf,
        avatarBg: tone.bg,
        avatarColor: tone.color,
        children: [],
      });
    });
  }

  let root = null;
  empById.forEach((node) => {
    if (!node.managerId || !empById.has(node.managerId)) {
      if (!root) root = node;
    } else {
      empById.get(node.managerId).children.push(node);
    }
  });

  return { root, nodeMap: empById };
}

function getAncestors(nodeId, nodeMap) {
  const path = [];
  let curr = nodeMap.get(nodeId);
  const visited = new Set();
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    path.unshift(curr);
    curr = curr.managerId ? nodeMap.get(curr.managerId) : null;
  }
  return path;
}

function OrgTreeNode({
  node,
  persona,
  collapsedIds,
  onToggleCollapse,
  selectedId,
  onSelect,
  highlightedIds,
  deptFilter,
  query,
}) {
  const hasChildren = node.children && node.children.length > 0;
  const isCollapsed = collapsedIds.has(node.id);
  const isSelected = selectedId === node.id;
  const isHighlighted = highlightedIds.has(node.id);

  const q = query.trim().toLowerCase();
  const matchesDept = deptFilter === 'All' || node.department === deptFilter || node.level === 'Executive';
  const matchesQuery =
    !q ||
    node.name.toLowerCase().includes(q) ||
    node.designation.toLowerCase().includes(q) ||
    node.department.toLowerCase().includes(q) ||
    node.id.toLowerCase().includes(q);
  const isDimmed = (deptFilter !== 'All' && !matchesDept && !isHighlighted) || (q && !matchesQuery);

  const levelClass =
    node.level === 'Executive'
      ? 'lvl-exec'
      : node.level === 'Department Head'
        ? 'lvl-head'
        : node.level === 'Manager'
          ? 'lvl-mgr'
          : 'lvl-ic';

  const statusDotClass =
    node.status === 'Present'
      ? 'present'
      : node.status === 'Late' || node.status === 'Checked Out'
        ? 'late'
        : 'leave';

  return (
    <li className="org-branch-item">
      <div
        className={`org-node-card ${levelClass} ${isSelected ? 'selected' : ''} ${
          node.isSelf ? 'is-self' : ''
        } ${isHighlighted ? 'chain-highlight' : ''} ${isDimmed ? 'dimmed' : ''}`}
        onClick={() => onSelect(node.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(node.id);
          }
        }}
      >
        <div className="org-node-top">
          {node.isSelf ? (
            <EmployeeAvatar persona={persona} size={36} />
          ) : (
            <div
              className="org-node-avatar"
              style={{ background: node.avatarBg, color: node.avatarColor }}
            >
              {getInitials(node.name)}
            </div>
          )}
          <div className="org-node-meta">
            <div className="org-node-name-row">
              <span className="org-node-name">{node.name}</span>
              {node.isSelf && <span className="org-you-pill">YOU</span>}
            </div>
            <div className="org-node-role">{node.designation}</div>
          </div>
          <span
            className={`org-status-dot ${statusDotClass}`}
            title={`Status: ${node.status}`}
          />
        </div>

        <div className="org-node-foot">
          <span className="org-dept-tag">{node.department}</span>
          <span className="org-id-txt">{node.id}</span>
        </div>

        {hasChildren && (
          <button
            type="button"
            className="org-collapse-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            aria-label={isCollapsed ? `Expand ${node.name}'s team` : `Collapse ${node.name}'s team`}
            title={isCollapsed ? 'Expand team' : 'Collapse team'}
          >
            {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
            <span>{node.children.length}</span>
          </button>
        )}
      </div>

      {hasChildren && !isCollapsed && (
        <ul className="org-children-list">
          {node.children.map((child) => (
            <OrgTreeNode
              key={child.id}
              node={child}
              persona={persona}
              collapsedIds={collapsedIds}
              onToggleCollapse={onToggleCollapse}
              selectedId={selectedId}
              onSelect={onSelect}
              highlightedIds={highlightedIds}
              deptFilter={deptFilter}
              query={query}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function OrgChartView({
  persona,
  personaKey,
  activeCompany,
  employees,
  punchState,
  onNavigate,
  onShowToast,
}) {
  const company = activeCompany || COMPANY;
  const [selectedId, setSelectedId] = useState(persona?.id || employees[0]?.id || 'EMP1001');
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [deptFilter, setDeptFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [highlightMyChain, setHighlightMyChain] = useState(true);

  const { root, nodeMap } = useMemo(
    () => buildOrgGraph(employees, persona, punchState, company),
    [employees, persona, punchState, company]
  );

  const myChainIds = useMemo(() => {
    const chain = getAncestors(persona?.id || 'EMP1001', nodeMap);
    return new Set(chain.map((n) => n.id));
  }, [persona?.id, nodeMap]);

  const highlightedIds = highlightMyChain ? myChainIds : new Set();

  const selectedNode = nodeMap.get(selectedId) || root;
  const reportingLine = useMemo(
    () => (selectedNode ? getAncestors(selectedNode.id, nodeMap) : []),
    [selectedNode, nodeMap]
  );

  const managerNode = selectedNode?.managerId ? nodeMap.get(selectedNode.managerId) : null;

  const departments = useMemo(() => {
    const set = new Set(['All']);
    nodeMap.forEach((n) => {
      if (n.department && n.department !== 'Executive') {
        set.add(n.department);
      }
    });
    return Array.from(set);
  }, [nodeMap]);

  const toggleCollapse = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (collapsedIds.size > 0) {
      setCollapsedIds(new Set());
    } else {
      const heads = new Set();
      nodeMap.forEach((n) => {
        if (n.level === 'Manager' && n.children?.length > 0) {
          heads.add(n.id);
        }
      });
      setCollapsedIds(heads);
    }
  };

  const handleSearchChange = (value) => {
    setQuery(value);
    if (value.trim()) {
      setCollapsedIds(new Set());
    }
  };

  return (
    <div className="module-page org-chart-page">
      <div className="module-header org-chart-header">
        <div>
          <div className="org-title-row">
            <h2>Organization Hierarchy</h2>
            <span className="pill-blue-soft">{nodeMap.size} Members · 4 Levels</span>
          </div>
          <p>{company.name} · Interactive reporting structure &amp; department teams</p>
        </div>

        <div className="module-actions-row">
          <button
            type="button"
            className={`btn-outline ${highlightMyChain ? 'primary-outline' : ''}`}
            onClick={() => setHighlightMyChain((v) => !v)}
          >
            <GitBranch size={14} />
            <span>{highlightMyChain ? 'My Reporting Line: On' : 'Highlight My Line'}</span>
          </button>
          <button type="button" className="btn-outline" onClick={handleToggleExpandAll}>
            <ChevronsUpDown size={14} />
            <span>{collapsedIds.size > 0 ? 'Expand All' : 'Compact Teams'}</span>
          </button>
          <button type="button" className="btn-primary" onClick={() => onNavigate('dashboard')}>
            <ArrowLeft size={14} />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="hrms-card org-toolbar-card">
        <div className="org-filter-tabs" role="tablist" aria-label="Filter by department">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              className={`org-dept-tab ${deptFilter === dept ? 'active' : ''}`}
              onClick={() => {
                setDeptFilter(dept);
                setCollapsedIds(new Set());
              }}
            >
              {dept}
            </button>
          ))}
        </div>

        <div className="org-search-wrap">
          <Search size={14} className="org-search-ico" />
          <input
            type="text"
            placeholder="Find employee, title, or ID..."
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            aria-label="Search organization chart"
          />
        </div>
      </div>

      {/* Main Split: Hierarchy Canvas + Selected Member Inspector */}
      <div className="org-workspace-grid">
        <div className="hrms-card org-canvas-card">
          <div className="org-level-legend">
            <span><i className="org-lvl-dot exec" /> Executive</span>
            <span><i className="org-lvl-dot head" /> Dept Head</span>
            <span><i className="org-lvl-dot mgr" /> Manager / Lead</span>
            <span><i className="org-lvl-dot ic" /> Team Member</span>
          </div>

          <div className="org-canvas-scroll">
            {root ? (
              <ul className="org-root-list">
                <OrgTreeNode
                  node={root}
                  persona={persona}
                  collapsedIds={collapsedIds}
                  onToggleCollapse={toggleCollapse}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  highlightedIds={highlightedIds}
                  deptFilter={deptFilter}
                  query={query}
                />
              </ul>
            ) : (
              <div className="admin-empty-box" style={{ margin: '24px 0' }}>
                No employees in the directory yet. Add employees from Admin Directory or create employee accounts to build the hierarchy chart.
              </div>
            )}
          </div>
        </div>

        {/* Selected Node Details Sidebar */}
        {selectedNode && (
          <aside className="hrms-card org-inspector-card" aria-label="Selected member details">
            <div className="org-ins-head">
              {selectedNode.isSelf ? (
                <EmployeeAvatar persona={persona} size={56} />
              ) : (
                <div
                  className="org-ins-avatar"
                  style={{ background: selectedNode.avatarBg, color: selectedNode.avatarColor }}
                >
                  {getInitials(selectedNode.name)}
                </div>
              )}
              <div className="org-ins-title">
                <div className="org-node-name-row">
                  <h3>{selectedNode.name}</h3>
                  {selectedNode.isSelf && <span className="org-you-pill">YOU</span>}
                </div>
                <p>{selectedNode.designation}</p>
                <span className={`status-badge ${selectedNode.status === 'Present' ? 'present' : 'late'}`}>
                  {selectedNode.status}
                </span>
              </div>
            </div>

            <div className="org-ins-meta">
              <div className="org-ins-row">
                <Building2 size={14} />
                <div>
                  <span>Department</span>
                  <strong>{selectedNode.department}</strong>
                </div>
              </div>
              <div className="org-ins-row">
                <Network size={14} />
                <div>
                  <span>Employee ID · Tier</span>
                  <strong>{selectedNode.id} · {selectedNode.level}</strong>
                </div>
              </div>
              <div className="org-ins-row">
                <MapPin size={14} />
                <div>
                  <span>Work Location</span>
                  <strong>{selectedNode.location}</strong>
                </div>
              </div>
              <div className="org-ins-row">
                <Mail size={14} />
                <div>
                  <span>Work Email</span>
                  <strong>{selectedNode.email}</strong>
                </div>
              </div>
            </div>

            {managerNode && (
              <div className="org-ins-section">
                <span className="org-ins-label">Reports To</span>
                <button
                  type="button"
                  className="org-person-pill"
                  onClick={() => setSelectedId(managerNode.id)}
                >
                  <span
                    className="org-mini-dot"
                    style={{ background: managerNode.avatarBg, color: managerNode.avatarColor }}
                  >
                    {getInitials(managerNode.name)}
                  </span>
                  <span>
                    <strong>{managerNode.name}</strong>
                    <small>{managerNode.designation}</small>
                  </span>
                </button>
              </div>
            )}

            <div className="org-ins-section">
              <span className="org-ins-label">Reporting Chain</span>
              <div className="org-chain-crumbs">
                {reportingLine.map((ancestor, i) => (
                  <React.Fragment key={ancestor.id}>
                    <button
                      type="button"
                      className={`org-crumb-btn ${ancestor.id === selectedNode.id ? 'current' : ''}`}
                      onClick={() => setSelectedId(ancestor.id)}
                    >
                      {ancestor.name.split(' ')[0]}
                    </button>
                    {i < reportingLine.length - 1 && <span className="org-crumb-sep">›</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {selectedNode.children?.length > 0 && (
              <div className="org-ins-section">
                <span className="org-ins-label">
                  Direct Reports ({selectedNode.children.length})
                </span>
                <div className="org-direct-list">
                  {selectedNode.children.map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      className="org-person-pill"
                      onClick={() => setSelectedId(rep.id)}
                    >
                      <span
                        className="org-mini-dot"
                        style={{ background: rep.avatarBg, color: rep.avatarColor }}
                      >
                        {getInitials(rep.name)}
                      </span>
                      <span>
                        <strong>{rep.name}</strong>
                        <small>{rep.designation}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="org-ins-actions">
              {selectedNode.isSelf ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onNavigate('personal-profile')}
                >
                  <UserCheck size={14} /> Open My Profile
                </button>
              ) : isAdminRole(personaKey) ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onNavigate('employees')}
                >
                  <Users size={14} /> Open Employee Directory
                </button>
              ) : null}
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  if (navigator?.clipboard?.writeText) {
                    navigator.clipboard.writeText(selectedNode.email).catch(() => {});
                  }
                  onShowToast?.(`Copied email: ${selectedNode.email}`);
                }}
              >
                <Mail size={14} /> Copy Email
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
