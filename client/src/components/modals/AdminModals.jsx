import React, { useState } from 'react';
import { X, UserPlus } from 'lucide-react';

export function AddEmployeeModal({ open, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Software Engineer');
  const [department, setDepartment] = useState('Engineering');
  const [email, setEmail] = useState('');
  const [salaryMonthly, setSalaryMonthly] = useState('75000');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      name,
      designation,
      department,
      email,
      salaryMonthly: Number(salaryMonthly) || 75000,
    });
    setName('');
    setEmail('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <UserPlus size={18} className="txt-blue" />
            <h3>Add New Employee</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Full Name
            <input
              type="text"
              placeholder="e.g., Meera Joshi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <div className="form-grid-2">
            <label>
              Designation
              <input value={designation} onChange={(e) => setDesignation(e.target.value)} required />
            </label>
            <label>
              Department
              <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                <option>Engineering</option>
                <option>Design</option>
                <option>Quality Assurance</option>
                <option>HR &amp; Ops</option>
                <option>Finance</option>
              </select>
            </label>
          </div>
          <div className="form-grid-2">
            <label>
              Work Email
              <input
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Monthly Net Salary (₹)
              <input
                type="number"
                min="10000"
                value={salaryMonthly}
                onChange={(e) => setSalaryMonthly(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Employee
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
