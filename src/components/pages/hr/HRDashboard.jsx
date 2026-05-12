'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Users, UserCheck, Briefcase, Building2,
  Search, Plus, Edit2, Trash2, X, Check, Loader2,
  RefreshCw, Eye, ChevronLeft, ChevronRight,
  BarChart3, Save, Award, MapPin, Mail, Phone,
  GraduationCap, Heart, Globe, User, Star,
  ArrowLeft
} from 'lucide-react';
import { useHrStats } from '@/lib/hooks';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// ─── Helpers ────────────────────────────────────────────────────────────────

function StatCard({ title, value, icon: Icon, color = 'blue', subtitle }) {
  const colors = {
    blue:   'from-blue-500 to-blue-600',
    green:  'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    red:    'from-red-500 to-red-600',
    cyan:   'from-cyan-500 to-cyan-600',
  };
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex items-start gap-4">
      <div className={`p-2.5 rounded-lg bg-gradient-to-br ${colors[color]} text-white`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-16 gap-3">
      <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
      <span className="text-gray-400 text-sm">{text}</span>
    </div>
  );
}

function EmployeeAvatar({ b64, name, size = 10 }) {
  if (b64) {
    return (
      <img
        src={`data:image/png;base64,${b64}`}
        alt={name}
        className={`w-${size} h-${size} rounded-full object-cover border-2 border-gray-200 dark:border-gray-700`}
      />
    );
  }
  const initials = (name || '?').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className={`w-${size} h-${size} rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm border-2 border-gray-200 dark:border-gray-700`}>
      {initials}
    </div>
  );
}

function StatusBadge({ type, label }) {
  const styles = {
    employee:  'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    intern:    'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    freelance: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    student:   'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    default:   'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[type] || styles.default}`}>
      {label || type}
    </span>
  );
}

const m2oName = (v) => (Array.isArray(v) ? v[1] : (v || '—'));
const m2oId = (v) => (Array.isArray(v) ? v[0] : v);
const fmtDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const genderLabels = { male: 'Male', female: 'Female', other: 'Other' };
const maritalLabels = { single: 'Single', married: 'Married', cohabitant: 'Legal Cohabitant', widower: 'Widower', divorced: 'Divorced' };
const certLabels = { graduate: 'Graduate', bachelor: 'Bachelor', master: 'Master', doctor: 'Doctor', other: 'Other' };


// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════

export default function HRDashboard() {
  const [activeTab, setActiveTab] = useState('employees');
  const [toast, setToast] = useState(null);
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useHrStats();

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const tabs = [
    { id: 'employees',   label: 'Employees',      icon: Users },
    { id: 'departments', label: 'Departments',     icon: Building2 },
    { id: 'jobs',        label: 'Job Positions',   icon: Briefcase },
    { id: 'skills',      label: 'Skills',          icon: Award },
    { id: 'reporting',   label: 'Reporting',       icon: BarChart3 },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white ${toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Human Resources</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Manage employees, departments, job positions & skills
        </p>
      </div>

      {/* Stat Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Employees" value={stats.total_employees} icon={Users} color="blue" subtitle={stats.archived_employees ? `${stats.archived_employees} archived` : undefined} />
          <StatCard title="Departments" value={stats.total_departments} icon={Building2} color="green" />
          <StatCard title="Job Positions" value={stats.total_jobs} icon={Briefcase} color="purple" subtitle={`${stats.total_open_positions} open positions`} />
          <StatCard title="Skills Assigned" value={stats.total_skills_assigned} icon={Award} color="orange" />
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-0 -mb-px overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'employees'   && <EmployeesTab showToast={showToast} />}
      {activeTab === 'departments' && <DepartmentsTab showToast={showToast} />}
      {activeTab === 'jobs'        && <JobsTab showToast={showToast} />}
      {activeTab === 'skills'      && <SkillsTab showToast={showToast} />}
      {activeTab === 'reporting'   && <ReportingTab stats={stats} />}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  EMPLOYEES TAB
// ═══════════════════════════════════════════════════════════════════════════════

function EmployeesTab({ showToast }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [lookups, setLookups] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [viewEmployee, setViewEmployee] = useState(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const LIMIT = 25;

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset: page * LIMIT, limit: LIMIT });
      if (search) params.set('search', search);
      if (deptFilter) params.set('department_id', deptFilter);
      const res = await fetch(`${API}/hr/employees?${params}`);
      const data = await res.json();
      setEmployees(data.employees || []);
      setTotal(data.total || 0);
    } catch (e) {
      showToast('Failed to load employees', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, page, showToast]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  useEffect(() => {
    fetch(`${API}/hr/lookups`).then(r => r.json()).then(setLookups).catch(() => {});
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to archive this employee?')) return;
    try {
      await fetch(`${API}/hr/employees/${id}`, { method: 'DELETE' });
      showToast('Employee archived');
      fetchEmployees();
    } catch { showToast('Failed to archive', 'error'); }
  };

  const handleView = async (id) => {
    try {
      const res = await fetch(`${API}/hr/employees/${id}`);
      const data = await res.json();
      setViewEmployee(data.employee);
    } catch { showToast('Failed to load employee details', 'error'); }
  };

  // ── Detail View ──
  if (viewEmployee) {
    return (
      <EmployeeDetailView
        employee={viewEmployee}
        onBack={() => setViewEmployee(null)}
        lookups={lookups}
        showToast={showToast}
        onRefresh={() => { setViewEmployee(null); fetchEmployees(); }}
      />
    );
  }

  // ── Form ──
  if (showForm) {
    return (
      <EmployeeForm
        employee={editingEmployee}
        lookups={lookups}
        onClose={() => { setShowForm(false); setEditingEmployee(null); }}
        onSaved={() => { setShowForm(false); setEditingEmployee(null); fetchEmployees(); showToast(editingEmployee ? 'Employee updated' : 'Employee created'); }}
        showToast={showToast}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0); }}
              className="w-full pl-10 pr-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          {lookups && (
            <select
              value={deptFilter}
              onChange={e => { setDeptFilter(e.target.value); setPage(0); }}
              className="px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm"
            >
              <option value="">All Departments</option>
              {lookups.departments?.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={fetchEmployees} className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Add Employee
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading employees..." /> : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Employee</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Job Title</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Department</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Work Email</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Work Phone</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Location</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Type</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {employees.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">No employees found</td></tr>
                ) : employees.map(emp => (
                  <tr key={emp.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar b64={emp.image_128} name={emp.name} size={8} />
                        <span className="font-medium text-gray-900 dark:text-white">{emp.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{emp.job_title || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m2oName(emp.department_id)}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{emp.work_email || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{emp.work_phone || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m2oName(emp.work_location_id)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge type={emp.employee_type} label={emp.employee_type} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleView(emp.id)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700" title="View">
                          <Eye className="w-4 h-4 text-gray-500" />
                        </button>
                        <button onClick={() => { setEditingEmployee(emp); setShowForm(true); }} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700" title="Edit">
                          <Edit2 className="w-4 h-4 text-gray-500" />
                        </button>
                        <button onClick={() => handleDelete(emp.id)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20" title="Archive">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          {total > LIMIT && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <span className="text-sm text-gray-500">
                Showing {page * LIMIT + 1}–{Math.min((page + 1) * LIMIT, total)} of {total}
              </span>
              <div className="flex gap-1">
                <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="p-1.5 rounded border border-gray-200 dark:border-gray-700 disabled:opacity-40">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setPage(p => p + 1)} disabled={(page + 1) * LIMIT >= total} className="p-1.5 rounded border border-gray-200 dark:border-gray-700 disabled:opacity-40">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}


// ─── Employee Detail View ───────────────────────────────────────────────────

function EmployeeDetailView({ employee, onBack, showToast }) {
  const emp = employee;
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
        <ArrowLeft className="w-4 h-4" /> Back to list
      </button>

      {/* Header Card */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-start gap-5">
          <EmployeeAvatar b64={emp.image_128} name={emp.name} size={16} />
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{emp.name}</h2>
            <p className="text-gray-500 dark:text-gray-400">{emp.job_title || '—'}</p>
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600 dark:text-gray-300">
              {emp.department_id && (
                <span className="flex items-center gap-1"><Building2 className="w-4 h-4" />{m2oName(emp.department_id)}</span>
              )}
              {emp.work_email && (
                <span className="flex items-center gap-1"><Mail className="w-4 h-4" />{emp.work_email}</span>
              )}
              {emp.work_phone && (
                <span className="flex items-center gap-1"><Phone className="w-4 h-4" />{emp.work_phone}</span>
              )}
              {emp.work_location_id && (
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{m2oName(emp.work_location_id)}</span>
              )}
            </div>
            <div className="flex gap-2 mt-3">
              <StatusBadge type={emp.employee_type} label={emp.employee_type} />
            </div>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Work Information */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-500" /> Work Information
          </h3>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Job Position</dt><dd className="font-medium">{m2oName(emp.job_id)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Department</dt><dd className="font-medium">{m2oName(emp.department_id)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Manager</dt><dd className="font-medium">{m2oName(emp.parent_id)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Coach</dt><dd className="font-medium">{m2oName(emp.coach_id)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Work Location</dt><dd className="font-medium">{m2oName(emp.work_location_id)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Working Hours</dt><dd className="font-medium">{m2oName(emp.resource_calendar_id)}</dd></div>
          </dl>
        </div>

        {/* Personal Information */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-green-500" /> Personal Information
          </h3>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Gender</dt><dd className="font-medium">{genderLabels[emp.sex] || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Birthday</dt><dd className="font-medium">{fmtDate(emp.birthday)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Marital Status</dt><dd className="font-medium">{maritalLabels[emp.marital] || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Nationality</dt><dd className="font-medium">{m2oName(emp.country_id)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">ID No.</dt><dd className="font-medium">{emp.identification_id || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Passport No.</dt><dd className="font-medium">{emp.passport_id || '—'}</dd></div>
          </dl>
        </div>

        {/* Education & Emergency */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-purple-500" /> Education & Emergency
          </h3>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Certificate</dt><dd className="font-medium">{certLabels[emp.certificate] || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Field of Study</dt><dd className="font-medium">{emp.study_field || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">School</dt><dd className="font-medium">{emp.study_school || '—'}</dd></div>
            <hr className="dark:border-gray-700" />
            <div className="flex justify-between"><dt className="text-gray-500">Emergency Contact</dt><dd className="font-medium">{emp.emergency_contact || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Emergency Phone</dt><dd className="font-medium">{emp.emergency_phone || '—'}</dd></div>
          </dl>
        </div>
      </div>

      {/* Skills */}
      {emp.skills && emp.skills.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-orange-500" /> Skills
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {emp.skills.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-medium text-sm">{m2oName(s.skill_id)}</p>
                  <p className="text-xs text-gray-500">{m2oName(s.skill_type_id)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{m2oName(s.skill_level_id)}</p>
                  <div className="w-16 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full mt-1">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${s.level_progress || 0}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resume */}
      {emp.resume_lines && emp.resume_lines.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 text-cyan-500" /> Resume
          </h3>
          <div className="space-y-3">
            {emp.resume_lines.map(r => (
              <div key={r.id} className="flex items-start gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-sm">{r.name}</p>
                  <p className="text-xs text-gray-500">{m2oName(r.line_type_id)}</p>
                  {r.description && <p className="text-xs text-gray-400 mt-1">{r.description}</p>}
                </div>
                <p className="text-xs text-gray-500 whitespace-nowrap">
                  {fmtDate(r.date_start)} – {fmtDate(r.date_end)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


// ─── Employee Form ──────────────────────────────────────────────────────────

function EmployeeForm({ employee, lookups, onClose, onSaved, showToast }) {
  const isEdit = !!employee;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: employee?.name || '',
    job_title: employee?.job_title || '',
    job_id: m2oId(employee?.job_id) || '',
    department_id: m2oId(employee?.department_id) || '',
    parent_id: m2oId(employee?.parent_id) || '',
    coach_id: m2oId(employee?.coach_id) || '',
    work_email: employee?.work_email || '',
    work_phone: employee?.work_phone || '',
    mobile_phone: employee?.mobile_phone || '',
    work_location_id: m2oId(employee?.work_location_id) || '',
    employee_type: employee?.employee_type || 'employee',
    marital: employee?.marital || '',
    birthday: employee?.birthday || '',
    sex: employee?.sex || '',
    country_id: m2oId(employee?.country_id) || '',
    study_field: employee?.study_field || '',
    study_school: employee?.study_school || '',
    certificate: employee?.certificate || '',
    identification_id: employee?.identification_id || '',
    emergency_contact: employee?.emergency_contact || '',
    emergency_phone: employee?.emergency_phone || '',
  });

  const update = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const handleSubmit = async () => {
    if (!form.name.trim()) { showToast('Employee name is required', 'error'); return; }
    setSaving(true);
    try {
      const body = {};
      for (const [k, v] of Object.entries(form)) {
        if (v !== '' && v !== null && v !== undefined) {
          body[k] = ['job_id', 'department_id', 'parent_id', 'coach_id', 'work_location_id', 'country_id'].includes(k)
            ? parseInt(v) : v;
        }
      }
      const url = isEdit ? `${API}/hr/employees/${employee.id}` : `${API}/hr/employees`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed');
      onSaved();
    } catch {
      showToast('Failed to save employee', 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none";
  const labelCls = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{isEdit ? 'Edit Employee' : 'New Employee'}</h2>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-5 h-5" /></button>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-6">
        {/* Basic Info */}
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className={labelCls}>Name *</label><input className={inputCls} value={form.name} onChange={e => update('name', e.target.value)} /></div>
            <div><label className={labelCls}>Job Title</label><input className={inputCls} value={form.job_title} onChange={e => update('job_title', e.target.value)} /></div>
            <div>
              <label className={labelCls}>Job Position</label>
              <select className={inputCls} value={form.job_id} onChange={e => update('job_id', e.target.value)}>
                <option value="">Select...</option>
                {lookups?.jobs?.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Department</label>
              <select className={inputCls} value={form.department_id} onChange={e => update('department_id', e.target.value)}>
                <option value="">Select...</option>
                {lookups?.departments?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Manager</label>
              <select className={inputCls} value={form.parent_id} onChange={e => update('parent_id', e.target.value)}>
                <option value="">Select...</option>
                {lookups?.managers?.map(m => <option key={m.id} value={m.id}>{m.name}{m.job_title ? ` - ${m.job_title}` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Coach</label>
              <select className={inputCls} value={form.coach_id} onChange={e => update('coach_id', e.target.value)}>
                <option value="">Select...</option>
                {lookups?.managers?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Employee Type</label>
              <select className={inputCls} value={form.employee_type} onChange={e => update('employee_type', e.target.value)}>
                <option value="employee">Employee</option>
                <option value="student">Student</option>
                <option value="intern">Intern</option>
                <option value="freelance">Freelance</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Contact Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className={labelCls}>Work Email</label><input className={inputCls} type="email" value={form.work_email} onChange={e => update('work_email', e.target.value)} /></div>
            <div><label className={labelCls}>Work Phone</label><input className={inputCls} value={form.work_phone} onChange={e => update('work_phone', e.target.value)} /></div>
            <div><label className={labelCls}>Mobile</label><input className={inputCls} value={form.mobile_phone} onChange={e => update('mobile_phone', e.target.value)} /></div>
            <div>
              <label className={labelCls}>Work Location</label>
              <select className={inputCls} value={form.work_location_id} onChange={e => update('work_location_id', e.target.value)}>
                <option value="">Select...</option>
                {lookups?.work_locations?.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Personal */}
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Personal Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Gender</label>
              <select className={inputCls} value={form.sex} onChange={e => update('sex', e.target.value)}>
                <option value="">Select...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div><label className={labelCls}>Birthday</label><input className={inputCls} type="date" value={form.birthday} onChange={e => update('birthday', e.target.value)} /></div>
            <div>
              <label className={labelCls}>Marital Status</label>
              <select className={inputCls} value={form.marital} onChange={e => update('marital', e.target.value)}>
                <option value="">Select...</option>
                <option value="single">Single</option>
                <option value="married">Married</option>
                <option value="cohabitant">Legal Cohabitant</option>
                <option value="widower">Widower</option>
                <option value="divorced">Divorced</option>
              </select>
            </div>
            <div><label className={labelCls}>ID Number</label><input className={inputCls} value={form.identification_id} onChange={e => update('identification_id', e.target.value)} /></div>
          </div>
        </div>

        {/* Education */}
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Education</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Certificate Level</label>
              <select className={inputCls} value={form.certificate} onChange={e => update('certificate', e.target.value)}>
                <option value="">Select...</option>
                <option value="graduate">Graduate</option>
                <option value="bachelor">Bachelor</option>
                <option value="master">Master</option>
                <option value="doctor">Doctor</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div><label className={labelCls}>Field of Study</label><input className={inputCls} value={form.study_field} onChange={e => update('study_field', e.target.value)} /></div>
            <div><label className={labelCls}>School</label><input className={inputCls} value={form.study_school} onChange={e => update('study_school', e.target.value)} /></div>
          </div>
        </div>

        {/* Emergency */}
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Emergency Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className={labelCls}>Contact Name</label><input className={inputCls} value={form.emergency_contact} onChange={e => update('emergency_contact', e.target.value)} /></div>
            <div><label className={labelCls}>Contact Phone</label><input className={inputCls} value={form.emergency_phone} onChange={e => update('emergency_phone', e.target.value)} /></div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button onClick={onClose} className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  DEPARTMENTS TAB
// ═══════════════════════════════════════════════════════════════════════════════

function DepartmentsTab({ showToast }) {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [lookups, setLookups] = useState(null);

  const fetchDepts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`${API}/hr/departments?${params}`);
      const data = await res.json();
      setDepartments(data.departments || []);
    } catch { showToast('Failed to load departments', 'error'); }
    finally { setLoading(false); }
  }, [search, showToast]);

  useEffect(() => { fetchDepts(); }, [fetchDepts]);
  useEffect(() => { fetch(`${API}/hr/lookups`).then(r => r.json()).then(setLookups).catch(() => {}); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Archive this department?')) return;
    try {
      await fetch(`${API}/hr/departments/${id}`, { method: 'DELETE' });
      showToast('Department archived');
      fetchDepts();
    } catch { showToast('Failed to archive', 'error'); }
  };

  if (showForm) {
    return (
      <DepartmentForm
        dept={editingDept}
        lookups={lookups}
        onClose={() => { setShowForm(false); setEditingDept(null); }}
        onSaved={() => { setShowForm(false); setEditingDept(null); fetchDepts(); showToast(editingDept ? 'Department updated' : 'Department created'); }}
        showToast={showToast}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text" placeholder="Search departments..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button onClick={fetchDepts} className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
            <Plus className="w-4 h-4" /> Add Department
          </button>
        </div>
      </div>

      {loading ? <LoadingSpinner text="Loading departments..." /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.length === 0 ? (
            <p className="col-span-full text-center py-12 text-gray-400">No departments found</p>
          ) : departments.map(dept => (
            <div key={dept.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-gradient-to-br from-green-500 to-green-600 text-white">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{dept.name}</h3>
                    {dept.complete_name && dept.complete_name !== dept.name && (
                      <p className="text-xs text-gray-500">{dept.complete_name}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditingDept(dept); setShowForm(true); }} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                    <Edit2 className="w-4 h-4 text-gray-500" />
                  </button>
                  <button onClick={() => handleDelete(dept.id)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Employees</dt>
                  <dd className="font-medium text-gray-900 dark:text-white">{dept.total_employee}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Manager</dt>
                  <dd className="font-medium text-gray-900 dark:text-white">{m2oName(dept.manager_id)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Parent</dt>
                  <dd className="font-medium text-gray-900 dark:text-white">{m2oName(dept.parent_id)}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


// ─── Department Form ─────────────────────────────────────────────────────────

function DepartmentForm({ dept, lookups, onClose, onSaved, showToast }) {
  const isEdit = !!dept;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: dept?.name || '',
    parent_id: m2oId(dept?.parent_id) || '',
    manager_id: m2oId(dept?.manager_id) || '',
  });

  const update = (f, v) => setForm(prev => ({ ...prev, [f]: v }));
  const inputCls = "w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none";
  const labelCls = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

  const handleSubmit = async () => {
    if (!form.name.trim()) { showToast('Name is required', 'error'); return; }
    setSaving(true);
    try {
      const body = { name: form.name };
      if (form.parent_id) body.parent_id = parseInt(form.parent_id);
      if (form.manager_id) body.manager_id = parseInt(form.manager_id);
      const url = isEdit ? `${API}/hr/departments/${dept.id}` : `${API}/hr/departments`;
      const res = await fetch(url, { method: isEdit ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed');
      onSaved();
    } catch { showToast('Failed to save department', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{isEdit ? 'Edit Department' : 'New Department'}</h2>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-5 h-5" /></button>
      </div>
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className={labelCls}>Name *</label><input className={inputCls} value={form.name} onChange={e => update('name', e.target.value)} /></div>
          <div>
            <label className={labelCls}>Parent Department</label>
            <select className={inputCls} value={form.parent_id} onChange={e => update('parent_id', e.target.value)}>
              <option value="">None</option>
              {lookups?.departments?.filter(d => d.id !== dept?.id).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Manager</label>
            <select className={inputCls} value={form.manager_id} onChange={e => update('manager_id', e.target.value)}>
              <option value="">None</option>
              {lookups?.managers?.map(m => <option key={m.id} value={m.id}>{m.name}{m.job_title ? ` - ${m.job_title}` : ''}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button onClick={onClose} className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  JOB POSITIONS TAB
// ═══════════════════════════════════════════════════════════════════════════════

function JobsTab({ showToast }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [lookups, setLookups] = useState(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`${API}/hr/jobs?${params}`);
      const data = await res.json();
      setJobs(data.jobs || []);
    } catch { showToast('Failed to load jobs', 'error'); }
    finally { setLoading(false); }
  }, [search, showToast]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);
  useEffect(() => { fetch(`${API}/hr/lookups`).then(r => r.json()).then(setLookups).catch(() => {}); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Archive this job position?')) return;
    try {
      await fetch(`${API}/hr/jobs/${id}`, { method: 'DELETE' });
      showToast('Job position archived');
      fetchJobs();
    } catch { showToast('Failed to archive', 'error'); }
  };

  if (showForm) {
    return (
      <JobForm
        job={editingJob}
        lookups={lookups}
        onClose={() => { setShowForm(false); setEditingJob(null); }}
        onSaved={() => { setShowForm(false); setEditingJob(null); fetchJobs(); showToast(editingJob ? 'Job updated' : 'Job created'); }}
        showToast={showToast}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text" placeholder="Search job positions..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button onClick={fetchJobs} className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
            <Plus className="w-4 h-4" /> Add Job Position
          </button>
        </div>
      </div>

      {loading ? <LoadingSpinner text="Loading job positions..." /> : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Job Position</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Department</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Current Employees</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Recruitment Target</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Expected Total</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {jobs.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No job positions found</td></tr>
                ) : jobs.map(job => (
                  <tr key={job.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                          <Briefcase className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{job.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m2oName(job.department_id)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                        {job.no_of_employee || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                        {job.no_of_recruitment || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-300">{job.expected_employees || 0}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => { setEditingJob(job); setShowForm(true); }} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                          <Edit2 className="w-4 h-4 text-gray-500" />
                        </button>
                        <button onClick={() => handleDelete(job.id)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}


// ─── Job Form ────────────────────────────────────────────────────────────────

function JobForm({ job, lookups, onClose, onSaved, showToast }) {
  const isEdit = !!job;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: job?.name || '',
    department_id: m2oId(job?.department_id) || '',
    no_of_recruitment: job?.no_of_recruitment ?? 1,
    description: job?.description || '',
    requirements: job?.requirements || '',
  });

  const update = (f, v) => setForm(prev => ({ ...prev, [f]: v }));
  const inputCls = "w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none";
  const labelCls = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

  const handleSubmit = async () => {
    if (!form.name.trim()) { showToast('Name is required', 'error'); return; }
    setSaving(true);
    try {
      const body = { name: form.name, no_of_recruitment: parseInt(form.no_of_recruitment) || 1 };
      if (form.department_id) body.department_id = parseInt(form.department_id);
      if (form.description) body.description = form.description;
      if (form.requirements) body.requirements = form.requirements;
      const url = isEdit ? `${API}/hr/jobs/${job.id}` : `${API}/hr/jobs`;
      const res = await fetch(url, { method: isEdit ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed');
      onSaved();
    } catch { showToast('Failed to save job position', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{isEdit ? 'Edit Job Position' : 'New Job Position'}</h2>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-5 h-5" /></button>
      </div>
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className={labelCls}>Position Name *</label><input className={inputCls} value={form.name} onChange={e => update('name', e.target.value)} /></div>
          <div>
            <label className={labelCls}>Department</label>
            <select className={inputCls} value={form.department_id} onChange={e => update('department_id', e.target.value)}>
              <option value="">None</option>
              {lookups?.departments?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>Recruitment Target</label><input className={inputCls} type="number" min="0" value={form.no_of_recruitment} onChange={e => update('no_of_recruitment', e.target.value)} /></div>
        </div>
        <div><label className={labelCls}>Requirements</label><textarea className={`${inputCls} min-h-[80px]`} value={form.requirements} onChange={e => update('requirements', e.target.value)} /></div>
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button onClick={onClose} className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  SKILLS TAB
// ═══════════════════════════════════════════════════════════════════════════════

function SkillsTab({ showToast }) {
  const [skillTypes, setSkillTypes] = useState([]);
  const [employeeSkills, setEmployeeSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [skillRes, empSkillRes] = await Promise.all([
        fetch(`${API}/hr/skills`).then(r => r.json()),
        fetch(`${API}/hr/employee-skills`).then(r => r.json()),
      ]);
      setSkillTypes(skillRes.skill_types || []);
      setEmployeeSkills(empSkillRes.employee_skills || []);
    } catch { showToast('Failed to load skills', 'error'); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return <LoadingSpinner text="Loading skills..." />;

  // Group employee skills by skill type
  const groupedByType = {};
  employeeSkills.forEach(es => {
    const typeId = m2oId(es.skill_type_id);
    if (!groupedByType[typeId]) groupedByType[typeId] = [];
    groupedByType[typeId].push(es);
  });

  return (
    <div className="space-y-6">
      {/* Skill Types Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {skillTypes.map(st => {
          const empCount = (groupedByType[st.id] || []).length;
          return (
            <div
              key={st.id}
              onClick={() => setSelectedType(selectedType?.id === st.id ? null : st)}
              className={`bg-white dark:bg-gray-900 rounded-xl border p-5 cursor-pointer transition-all hover:shadow-md ${
                selectedType?.id === st.id
                  ? 'border-blue-500 ring-2 ring-blue-200 dark:ring-blue-800'
                  : 'border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 text-white">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{st.name}</h3>
                    <p className="text-xs text-gray-500">{st.skills?.length || 0} skills</p>
                  </div>
                </div>
                <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                  {empCount} assigned
                </span>
              </div>
              {/* Levels */}
              {st.levels && st.levels.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {st.levels.map(l => (
                    <span key={l.id} className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                      {l.name} ({l.level_progress}%)
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Type Detail */}
      {selectedType && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
            {selectedType.name} — Skills & Assignments
          </h3>

          {/* Skills in this type */}
          <div className="mb-4">
            <p className="text-sm text-gray-500 mb-2">Available Skills</p>
            <div className="flex flex-wrap gap-2">
              {selectedType.skills?.map(s => (
                <span key={s.id} className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm font-medium">
                  {s.name}
                </span>
              ))}
            </div>
          </div>

          {/* Employee assignments for this type */}
          {groupedByType[selectedType.id] && groupedByType[selectedType.id].length > 0 ? (
            <div>
              <p className="text-sm text-gray-500 mb-2">Employee Assignments</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-300">Employee</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-300">Skill</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-300">Level</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-300">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {groupedByType[selectedType.id].map(es => (
                      <tr key={es.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                        <td className="px-3 py-2 font-medium">{m2oName(es.employee_id)}</td>
                        <td className="px-3 py-2">{m2oName(es.skill_id)}</td>
                        <td className="px-3 py-2">{m2oName(es.skill_level_id)}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${es.level_progress || 0}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{es.level_progress || 0}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No employees assigned to this skill type yet</p>
          )}
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  REPORTING TAB
// ═══════════════════════════════════════════════════════════════════════════════

function ReportingTab({ stats }) {
  if (!stats) return <LoadingSpinner text="Loading reports..." />;

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

  return (
    <div className="space-y-6">
      {/* Department Breakdown */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-green-500" /> Department Distribution
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stats.department_breakdown?.map((d, i) => (
            <div key={d.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <div className="flex-1">
                <p className="font-medium text-sm">{d.name}</p>
              </div>
              <span className="text-sm font-bold">{d.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Demographics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Gender */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-500" /> Gender Distribution
          </h3>
          <div className="space-y-3">
            {Object.entries(stats.gender_breakdown || {}).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-sm font-medium capitalize">{genderLabels[key] || key}</span>
                <span className="text-sm font-bold">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Marital Status */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Heart className="w-4 h-4 text-red-500" /> Marital Status
          </h3>
          <div className="space-y-3">
            {Object.entries(stats.marital_breakdown || {}).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-sm font-medium capitalize">{maritalLabels[key] || key}</span>
                <span className="text-sm font-bold">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Education */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-purple-500" /> Education Level
          </h3>
          <div className="space-y-3">
            {Object.entries(stats.education_breakdown || {}).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-sm font-medium capitalize">{certLabels[key] || key}</span>
                <span className="text-sm font-bold">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Skill Types */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Award className="w-4 h-4 text-orange-500" /> Skill Types Overview
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stats.skill_type_breakdown?.map((st, i) => (
            <div key={st.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <div className="flex-1">
                <p className="font-medium text-sm">{st.name}</p>
                <p className="text-xs text-gray-500">{st.count} skills defined</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
