'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  KeyRound,
  Pencil,
  Power,
  RotateCcw,
  Search,
  UserPlus
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatusBadge } from '@/components/StatusBadge';
import { TempPasswordModal } from '@/components/TempPasswordModal';
import { ApiError, apiRequest } from '@/lib/api';
import { validatePhoneNumber } from '@/lib/validation';
import { EmployeeListItem, EmployeeListResponse, User } from '@/types';

interface EmployeeFormState {
  employeeId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  designation: string;
}

const EMPTY_FORM: EmployeeFormState = {
  employeeId: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  department: '',
  designation: ''
};

function EmployeesContent() {
  const searchParams = useSearchParams();

  const [data, setData] = useState<EmployeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add / Edit modals
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EmployeeListItem | null>(null);
  const [form, setForm] = useState<EmployeeFormState>(EMPTY_FORM);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Action confirmations
  const [confirmAction, setConfirmAction] = useState<{
    type: 'deactivate' | 'reactivate' | 'reset';
    employee: EmployeeListItem;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Generated temporary password display
  const [tempCreds, setTempCreds] = useState<{
    employeeName: string;
    employeeEmail: string;
    employeeCode: string;
    temporaryPassword: string;
    mode: 'created' | 'reset';
  } | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setForm(EMPTY_FORM);
      setFormError(null);
      setAddOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (banner?.type !== 'success') return;
    const timer = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [banner]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (departmentFilter !== 'all') qs.set('department', departmentFilter);

      const res = await apiRequest<EmployeeListResponse>(`/employees?${qs.toString()}`);
      setData(res.data);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to load employee records.'
      });
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, departmentFilter]);

  useEffect(() => {
    void fetchEmployees();
  }, [fetchEmployees]);

  const openAddModal = () => {
    setForm(EMPTY_FORM);
    setPhoneError(null);
    setFormError(null);
    setAddOpen(true);
  };

  const openEditModal = (emp: EmployeeListItem) => {
    setEditTarget(emp);
    setForm({
      employeeId: emp.employeeId,
      fullName: emp.fullName,
      email: emp.email,
      phoneNumber: emp.phoneNumber,
      department: emp.department,
      designation: emp.designation
    });
    setPhoneError(null);
    setFormError(null);
  };

  const handlePhoneChange = (value: string) => {
    setForm((prev) => ({ ...prev, phoneNumber: value }));
    if (phoneError) {
      setPhoneError(validatePhoneNumber(value));
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const phoneValidationMsg = validatePhoneNumber(form.phoneNumber);
    if (phoneValidationMsg) {
      setPhoneError(phoneValidationMsg);
      return;
    }
    setPhoneError(null);

    setSaving(true);
    try {
      const payload = {
        ...(form.employeeId.trim() ? { employeeId: form.employeeId.trim() } : {}),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        department: form.department.trim(),
        designation: form.designation.trim()
      };

      const res = await apiRequest<{ employee: User; temporaryPassword: string }>('/employees', {
        method: 'POST',
        body: payload
      });

      setAddOpen(false);
      setTempCreds({
        employeeName: res.data.employee.fullName,
        employeeEmail: res.data.employee.email,
        employeeCode: res.data.employee.employeeId,
        temporaryPassword: res.data.temporaryPassword,
        mode: 'created'
      });
      setBanner({
        type: 'success',
        text: `Created account for ${res.data.employee.fullName} (${res.data.employee.employeeId}).`
      });
      await fetchEmployees();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not create employee account.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setFormError(null);

    const phoneValidationMsg = validatePhoneNumber(form.phoneNumber);
    if (phoneValidationMsg) {
      setPhoneError(phoneValidationMsg);
      return;
    }
    setPhoneError(null);

    setSaving(true);
    try {
      await apiRequest(`/employees/${editTarget.id}`, {
        method: 'PATCH',
        body: {
          employeeId: form.employeeId.trim(),
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phoneNumber: form.phoneNumber.trim(),
          department: form.department.trim(),
          designation: form.designation.trim()
        }
      });
      setEditTarget(null);
      setBanner({ type: 'success', text: `Updated record for ${form.fullName.trim()}.` });
      await fetchEmployees();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not update employee details.');
    } finally {
      setSaving(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      const { type, employee } = confirmAction;
      if (type === 'deactivate') {
        await apiRequest(`/employees/${employee.id}/deactivate`, { method: 'PATCH' });
        setBanner({
          type: 'success',
          text: `${employee.fullName} has been deactivated and signed out.`
        });
      } else if (type === 'reactivate') {
        await apiRequest(`/employees/${employee.id}/reactivate`, { method: 'PATCH' });
        setBanner({
          type: 'success',
          text: `${employee.fullName} has been reactivated.`
        });
      } else if (type === 'reset') {
        const res = await apiRequest<{ employee: User; temporaryPassword: string }>(
          `/employees/${employee.id}/reset-password`,
          { method: 'POST' }
        );
        setTempCreds({
          employeeName: res.data.employee.fullName,
          employeeEmail: res.data.employee.email,
          employeeCode: res.data.employee.employeeId,
          temporaryPassword: res.data.temporaryPassword,
          mode: 'reset'
        });
        setBanner({
          type: 'success',
          text: `Generated a new temporary password for ${employee.fullName}.`
        });
      }
      setConfirmAction(null);
      await fetchEmployees();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Action failed. Please try again.'
      });
      setConfirmAction(null);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AppShell
        title="Employee Management"
        subtitle="Add, search, update, reset credentials, and manage employee accounts"
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 transition shadow-xs"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Employee</span>
          </button>
        }
      >
        {banner && (
          <div
            className={`mb-5 rounded-xl border p-3.5 flex items-center justify-between gap-3 text-sm ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Quick stats strip */}
        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Staff
              </p>
              <p className="text-xl font-bold text-navy-900 mt-0.5">{data.summary.totalEmployees}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Active Accounts
              </p>
              <p className="text-xl font-bold text-emerald-700 mt-0.5">
                {data.summary.activeEmployees}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Deactivated
              </p>
              <p className="text-xl font-bold text-slate-600 mt-0.5">
                {data.summary.inactiveEmployees}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Checked In Now
              </p>
              <p className="text-xl font-bold text-amber-600 mt-0.5">
                {data.summary.checkedInNow}
              </p>
            </div>
          </div>
        )}

        {/* Search & filters bar */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 mb-5 shadow-xs">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by employee name, ID, email, or department..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-700 focus:outline-none focus:border-navy-700"
                aria-label="Filter by status"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Deactivated</option>
              </select>

              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-700 focus:outline-none focus:border-navy-700"
                aria-label="Filter by department"
              >
                <option value="all">All Departments</option>
                {data?.departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Employee Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading employees...</div>
          ) : !data || data.employees.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-navy-900">No matching employees found</p>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search query or add a new employee account.
              </p>
              {(search || statusFilter !== 'all' || departmentFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                    setDepartmentFilter('all');
                  }}
                  className="mt-4 inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-navy-800 hover:bg-slate-50 transition"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-5">Employee</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Department & Role</th>
                    <th className="py-3 px-4">Attendance</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <Link
                          href={`/admin/employees/${emp.id}`}
                          className="font-semibold text-navy-900 hover:text-navy-600"
                        >
                          {emp.fullName}
                        </Link>
                        <p className="text-xs font-mono text-slate-500">{emp.employeeId}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-slate-700 text-xs sm:text-sm">{emp.email}</p>
                        <p className="text-xs text-slate-400">{emp.phoneNumber}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">{emp.department}</p>
                        <p className="text-xs text-slate-500">{emp.designation}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        {emp.attendanceStatus === 'checked_in' ? (
                          <StatusBadge variant="success" dot>
                            Checked In
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral">Checked Out</StatusBadge>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          {emp.isActive ? (
                            <StatusBadge variant="info">Active</StatusBadge>
                          ) : (
                            <StatusBadge variant="danger">Deactivated</StatusBadge>
                          )}
                          {emp.isActive && emp.mustChangePassword && (
                            <span className="text-[11px] font-medium text-amber-700">
                              Pending first login
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/employees/${emp.id}`}
                            title="View Profile"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-navy-900 hover:bg-navy-50 transition"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">View</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(emp)}
                            title="Edit Employee"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-navy-900 hover:bg-navy-50 transition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'reset', employee: emp })}
                            title="Reset Temporary Password"
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          {emp.isActive ? (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({ type: 'deactivate', employee: emp })
                              }
                              title="Deactivate Employee"
                              className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition"
                            >
                              <Power className="h-4 w-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({ type: 'reactivate', employee: emp })
                              }
                              title="Reactivate Employee"
                              className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add Employee Modal */}
        <Modal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          title="Add New Employee"
          subtitle="A secure temporary password will be auto-generated for the employee's first login."
        >
          {formError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleCreateEmployee} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Employee ID <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  placeholder="Auto-generated (e.g. EMP-005)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Saman Kumara"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@workpulse.com"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={form.phoneNumber}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  onBlur={() => setPhoneError(validatePhoneNumber(form.phoneNumber))}
                  placeholder="+94 77 123 4567 or 0771234567"
                  aria-invalid={Boolean(phoneError)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none ${
                    phoneError
                      ? 'border-rose-400 focus:border-rose-600'
                      : 'border-slate-300 focus:border-navy-700'
                  }`}
                />
                {phoneError ? (
                  <p className="mt-1 text-xs text-rose-600">{phoneError}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Standard format: +94 77 123 4567 or 0771234567
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department *
                </label>
                <input
                  type="text"
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. Engineering"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Designation *
                </label>
                <input
                  type="text"
                  required
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="e.g. Software Engineer"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 disabled:bg-navy-400"
              >
                {saving ? 'Creating...' : 'Create Employee'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Edit Employee Modal */}
        <Modal
          open={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          title="Edit Employee Record"
          subtitle={editTarget ? `Updating profile for ${editTarget.employeeId}` : undefined}
        >
          {formError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleUpdateEmployee} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Employee ID *
                </label>
                <input
                  type="text"
                  required
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={form.phoneNumber}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  onBlur={() => setPhoneError(validatePhoneNumber(form.phoneNumber))}
                  placeholder="+94 77 123 4567 or 0771234567"
                  aria-invalid={Boolean(phoneError)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none ${
                    phoneError
                      ? 'border-rose-400 focus:border-rose-600'
                      : 'border-slate-300 focus:border-navy-700'
                  }`}
                />
                {phoneError && <p className="mt-1 text-xs text-rose-600">{phoneError}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department *
                </label>
                <input
                  type="text"
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Designation *
                </label>
                <input
                  type="text"
                  required
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 disabled:bg-navy-400"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Confirm Deactivate / Reactivate / Reset Password Modal */}
        <Modal
          open={Boolean(confirmAction)}
          onClose={() => setConfirmAction(null)}
          title={
            confirmAction?.type === 'deactivate'
              ? 'Deactivate Employee Account'
              : confirmAction?.type === 'reactivate'
                ? 'Reactivate Employee Account'
                : 'Reset Temporary Password'
          }
        >
          {confirmAction && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                {confirmAction.type === 'deactivate' && (
                  <>
                    Are you sure you want to deactivate{' '}
                    <span className="font-semibold text-navy-900">
                      {confirmAction.employee.fullName}
                    </span>
                    ? Their active login session will be revoked immediately, any open check-in
                    session will be closed, and they will not be able to sign in while deactivated.
                    Historical attendance records will be preserved.
                  </>
                )}
                {confirmAction.type === 'reactivate' && (
                  <>
                    Reactivate{' '}
                    <span className="font-semibold text-navy-900">
                      {confirmAction.employee.fullName}
                    </span>{' '}
                    so they can log in and record attendance again?
                  </>
                )}
                {confirmAction.type === 'reset' && (
                  <>
                    Generate a new temporary password for{' '}
                    <span className="font-semibold text-navy-900">
                      {confirmAction.employee.fullName}
                    </span>
                    ? Their current session will be invalidated and they will be required to choose
                    a new password on their next login.
                  </>
                )}
              </p>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void executeConfirmedAction()}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition ${
                    confirmAction.type === 'deactivate'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : confirmAction.type === 'reactivate'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  {actionBusy
                    ? 'Processing...'
                    : confirmAction.type === 'deactivate'
                      ? 'Deactivate Account'
                      : confirmAction.type === 'reactivate'
                        ? 'Reactivate Account'
                        : 'Generate Temporary Password'}
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* One-time temporary password modal */}
        {tempCreds && (
          <TempPasswordModal
            open={Boolean(tempCreds)}
            onClose={() => setTempCreds(null)}
            employeeName={tempCreds.employeeName}
            employeeEmail={tempCreds.employeeEmail}
            employeeCode={tempCreds.employeeCode}
            temporaryPassword={tempCreds.temporaryPassword}
            mode={tempCreds.mode}
          />
        )}
      </AppShell>
    </ProtectedRoute>
  );
}

export default function AdminEmployeesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa] text-sm text-slate-500">
          Loading employee directory...
        </div>
      }
    >
      <EmployeesContent />
    </Suspense>
  );
}
