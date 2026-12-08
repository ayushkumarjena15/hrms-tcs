import React, { useState } from 'react';
import { UserPlus, Search } from 'lucide-react';

export function EmployeeDirectoryView({ employees, onOpenAddEmployee }) {
  const [query, setQuery] = useState('');
  const [dept, setDept] = useState('All');
  const depts = ['All', 'Engineering', 'Design', 'Quality Assurance', 'HR & Ops', 'Finance'];

  const filtered = employees.filter((e) => {
    const matchQ =
      e.name.toLowerCase().includes(query.toLowerCase()) ||
      e.id.toLowerCase().includes(query.toLowerCase()) ||
      e.designation.toLowerCase().includes(query.toLowerCase());
    const matchDept = dept === 'All' || e.department === dept;
    return matchQ && matchDept;
  });

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Employee Directory ({employees.length})</h2>
          <p>Admin view of all active employees, departments, and today&apos;s attendance status.</p>
        </div>
        <button type="button" className="btn-primary" onClick={onOpenAddEmployee}>
          <UserPlus size={15} /> Add Employee
        </button>
      </div>

      <div className="dir-toolbar">
        <div className="dir-search">
          <Search size={15} className="muted" />
          <input
            type="text"
            placeholder="Filter by name, ID, or designation..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="tab-pills">
          {depts.map((d) => (
            <button key={d} type="button" className={dept === d ? 'active' : ''} onClick={() => setDept(d)}>
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="hrms-card">
        <table className="hrms-table">
          <thead>
            <tr>
              <th>Emp ID</th>
              <th>Name &amp; Email</th>
              <th>Designation</th>
              <th>Department</th>
              <th>Location</th>
              <th>Check-In</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="7">
                  <div className="admin-empty-box">
                    {employees.length === 0 ? 'No employees added yet.' : 'No matching employees found.'}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((emp) => (
              <tr key={emp.id}>
                <td><strong>{emp.id}</strong></td>
                <td>
                  <strong>{emp.name}</strong>
                  <div className="muted" style={{ fontSize: 11 }}>{emp.email}</div>
                </td>
                <td>{emp.designation}</td>
                <td>{emp.department}</td>
                <td>{emp.location}</td>
                <td>{emp.checkIn}</td>
                <td>
                  <span
                    className={`status-badge ${
                      emp.status === 'Present' ? 'present' : emp.status === 'Late' ? 'late' : 'absent'
                    }`}
                  >
                    {emp.status}
                  </span>
                </td>
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
