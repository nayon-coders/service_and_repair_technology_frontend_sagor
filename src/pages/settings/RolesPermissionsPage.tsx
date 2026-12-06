import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  Users,
  Plus,
  Save,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
  Lock,
  UserPlus,
  X,
  CheckSquare,
  Square,
} from 'lucide-react';
import { Button } from '../../components/common';
import {
  PERMISSION_MODULES,
  CrudAction,
  PermissionModuleDef,
} from '../../config/permissions';
import {
  RoleDetail,
  AdminUserAccount,
  fetchAdminRoles,
  createAdminRole,
  updateAdminRole,
  deleteAdminRole,
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
} from '../../services/adminService';
import { fetchEmployees } from '../../services/employeeService';
import { EmployeeRecord } from '../../types';
import { usePermission } from '../../hooks/usePermission';
import { useAuth } from '../../hooks/useAuth';

export const RolesPermissionsPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { canCreate, canEdit, canDelete } = usePermission();

  const [activeTab, setActiveTab] = useState<'ROLES' | 'USERS'>('ROLES');
  const [roles, setRoles] = useState<RoleDetail[]>([]);
  const [users, setUsers] = useState<AdminUserAccount[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Selected Role & Permission Matrix Draft
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [draftPerms, setDraftPerms] = useState<Set<string>>(new Set());
  const [savingPerms, setSavingPerms] = useState<boolean>(false);

  // Role Create / Edit Modal
  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(false);
  const [editingRole, setEditingRole] = useState<RoleDetail | null>(null);
  const [roleNameInput, setRoleNameInput] = useState<string>('');
  const [roleDescInput, setRoleDescInput] = useState<string>('');
  const [roleSubmitting, setRoleSubmitting] = useState<boolean>(false);

  // User Create / Edit Modal
  const [isUserModalOpen, setIsUserModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<AdminUserAccount | null>(null);
  const [userNameInput, setUserNameInput] = useState<string>('');
  const [userEmailInput, setUserEmailInput] = useState<string>('');
  const [userPasswordInput, setUserPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [userRoleIdInput, setUserRoleIdInput] = useState<string>('');
  const [userActiveInput, setUserActiveInput] = useState<boolean>(true);
  const [userSubmitting, setUserSubmitting] = useState<boolean>(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rolesData, usersData] = await Promise.all([
        fetchAdminRoles(),
        fetchAdminUsers(),
      ]);
      setRoles(rolesData);
      setUsers(usersData);

      if (rolesData.length > 0) {
        const currentSelected =
          rolesData.find((r) => r.id === selectedRoleId) ||
          rolesData.find((r) => r.name === 'Employee') ||
          rolesData[0];
        setSelectedRoleId(currentSelected.id);
        setDraftPerms(new Set(currentSelected.permissionKeys || []));
      }

      fetchEmployees({ limit: 200 })
        .then((res) => setEmployees(res.items || []))
        .catch(() => {});
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'রোল ও পারমিশন লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId]
  );

  const isSelectedSuperAdmin = selectedRole?.name === 'Super Admin';

  // Group modules by section for clear visual matrix
  const groupedModules = useMemo(() => {
    const groups = new Map<string, PermissionModuleDef[]>();
    for (const mod of PERMISSION_MODULES) {
      if (!groups.has(mod.group)) groups.set(mod.group, []);
      groups.get(mod.group)!.push(mod);
    }
    return Array.from(groups.entries());
  }, []);

  const handleSelectRole = (role: RoleDetail) => {
    setSelectedRoleId(role.id);
    setDraftPerms(new Set(role.permissionKeys || []));
    setFeedback(null);
  };

  // Toggle single CRUD checkbox with smart Read dependency
  const handleToggleAction = (mod: PermissionModuleDef, action: CrudAction) => {
    if (isSelectedSuperAdmin || !canEdit('settings.roles')) return;
    const key = `${mod.key}.${action}`;
    setDraftPerms((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
        // Unchecking Read automatically unchecks Create, Edit, Delete for that module
        if (action === 'view') {
          mod.actions.forEach((a) => next.delete(`${mod.key}.${a}`));
        }
      } else {
        next.add(key);
        // Checking Create/Edit/Delete automatically checks Read for that module
        if (action !== 'view' && mod.actions.includes('view')) {
          next.add(`${mod.key}.view`);
        }
      }
      return next;
    });
  };

  // Toggle all actions in a single module row
  const handleToggleModuleAll = (mod: PermissionModuleDef) => {
    if (isSelectedSuperAdmin || !canEdit('settings.roles')) return;
    const allKeys = mod.actions.map((a) => `${mod.key}.${a}`);
    const hasAll = allKeys.every((k) => draftPerms.has(k));

    setDraftPerms((prev) => {
      const next = new Set(prev);
      if (hasAll) {
        allKeys.forEach((k) => next.delete(k));
      } else {
        allKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  };

  const handleSelectAllPerms = () => {
    if (isSelectedSuperAdmin || !canEdit('settings.roles')) return;
    const all = new Set<string>();
    PERMISSION_MODULES.forEach((m) => m.actions.forEach((a) => all.add(`${m.key}.${a}`)));
    setDraftPerms(all);
  };

  const handleReadOnlyAllPerms = () => {
    if (isSelectedSuperAdmin || !canEdit('settings.roles')) return;
    const readOnly = new Set<string>();
    PERMISSION_MODULES.forEach((m) => {
      if (m.actions.includes('view')) readOnly.add(`${m.key}.view`);
    });
    setDraftPerms(readOnly);
  };

  const handleClearAllPerms = () => {
    if (isSelectedSuperAdmin || !canEdit('settings.roles')) return;
    setDraftPerms(new Set());
  };

  const handleSavePermissions = async () => {
    if (!selectedRole || isSelectedSuperAdmin) return;
    setSavingPerms(true);
    setFeedback(null);
    try {
      const updated = await updateAdminRole(selectedRole.id, {
        permissionKeys: Array.from(draftPerms),
      });
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setDraftPerms(new Set(updated.permissionKeys));
      setFeedback({
        type: 'success',
        message: `"${updated.name}" রোলের পারমিশন সফলভাবে সংরক্ষণ করা হয়েছে!`,
      });
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'পারমিশন সেভ করা যায়নি।' });
    } finally {
      setSavingPerms(false);
    }
  };

  // Role Modal Handlers
  const openCreateRoleModal = () => {
    setEditingRole(null);
    setRoleNameInput('');
    setRoleDescInput('');
    setIsRoleModalOpen(true);
  };

  const openEditRoleModal = (role: RoleDetail) => {
    setEditingRole(role);
    setRoleNameInput(role.name);
    setRoleDescInput(role.description || '');
    setIsRoleModalOpen(true);
  };

  const handleRoleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleNameInput.trim()) return;
    setRoleSubmitting(true);
    setFeedback(null);
    try {
      if (editingRole) {
        const updated = await updateAdminRole(editingRole.id, {
          name: roleNameInput.trim(),
          description: roleDescInput.trim(),
        });
        setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setFeedback({ type: 'success', message: `রোল "${updated.name}" আপডেট হয়েছে।` });
      } else {
        const created = await createAdminRole({
          name: roleNameInput.trim(),
          description: roleDescInput.trim(),
          permissionKeys: ['settings.profile.view', 'settings.change-password.view'],
        });
        setRoles((prev) => [...prev, created]);
        setSelectedRoleId(created.id);
        setDraftPerms(new Set(created.permissionKeys));
        setFeedback({
          type: 'success',
          message: `নতুন রোল "${created.name}" তৈরি হয়েছে। এখন ডানদিক থেকে CRUD পারমিশন নির্ধারণ করুন।`,
        });
      }
      setIsRoleModalOpen(false);
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'রোল সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setRoleSubmitting(false);
    }
  };

  const handleDeleteRole = async (role: RoleDetail) => {
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${role.name}" রোলটি মুছে ফেলতে চান?`)) return;
    try {
      await deleteAdminRole(role.id);
      const remaining = roles.filter((r) => r.id !== role.id);
      setRoles(remaining);
      if (selectedRoleId === role.id && remaining.length > 0) {
        handleSelectRole(remaining[0]);
      }
      setFeedback({ type: 'success', message: `"${role.name}" রোল মুছে ফেলা হয়েছে।` });
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'রোল মুছে ফেলা যায়নি।' });
    }
  };

  // User Modal Handlers
  const openCreateUserModal = () => {
    setEditingUser(null);
    setUserNameInput('');
    setUserEmailInput('');
    setUserPasswordInput('');
    setShowPassword(false);
    const defaultEmpRole = roles.find((r) => r.name === 'Employee') || roles[0];
    setUserRoleIdInput(defaultEmpRole?.id || '');
    setUserActiveInput(true);
    setIsUserModalOpen(true);
  };

  const openEditUserModal = (account: AdminUserAccount) => {
    setEditingUser(account);
    setUserNameInput(account.name);
    setUserEmailInput(account.email);
    setUserPasswordInput('');
    setShowPassword(false);
    setUserRoleIdInput(account.roleId || '');
    setUserActiveInput(account.isActive);
    setIsUserModalOpen(true);
  };

  const handleQuickFillEmployee = (empId: string) => {
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;
    setUserNameInput(emp.name);
    if (emp.email) setUserEmailInput(emp.email);
  };

  const handleUserModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserSubmitting(true);
    setFeedback(null);
    try {
      if (editingUser) {
        const updated = await updateAdminUser(editingUser.id, {
          name: userNameInput.trim(),
          email: userEmailInput.trim(),
          password: userPasswordInput.trim() ? userPasswordInput : undefined,
          roleId: userRoleIdInput,
          isActive: userActiveInput,
        });
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        setFeedback({ type: 'success', message: `"${updated.name}" অ্যাকাউন্ট আপডেট হয়েছে।` });
      } else {
        const created = await createAdminUser({
          name: userNameInput.trim(),
          email: userEmailInput.trim(),
          password: userPasswordInput,
          roleId: userRoleIdInput,
          isActive: userActiveInput,
        });
        setUsers((prev) => [created, ...prev]);
        setFeedback({
          type: 'success',
          message: `"${created.name}"-এর লগইন অ্যাকাউন্ট তৈরি হয়েছে! তিনি এখন একই লগইন পেজ থেকে লগইন করতে পারবেন।`,
        });
      }
      // Refresh role counts
      fetchAdminRoles().then(setRoles).catch(() => {});
      setIsUserModalOpen(false);
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'ইউজার সংরক্ষণ করা যায়নি।' });
    } finally {
      setUserSubmitting(false);
    }
  };

  const handleDeleteUser = async (account: AdminUserAccount) => {
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${account.name}" (${account.email}) অ্যাকাউন্টটি মুছে ফেলতে চান?`)) {
      return;
    }
    try {
      await deleteAdminUser(account.id);
      setUsers((prev) => prev.filter((u) => u.id !== account.id));
      fetchAdminRoles().then(setRoles).catch(() => {});
      setFeedback({ type: 'success', message: `"${account.name}" অ্যাকাউন্ট মুছে ফেলা হয়েছে।` });
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'অ্যাকাউন্ট মুছে ফেলা যায়নি।' });
    }
  };

  const handleToggleUserActive = async (account: AdminUserAccount) => {
    if (!canEdit('settings.roles')) return;
    try {
      const updated = await updateAdminUser(account.id, { isActive: !account.isActive });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'স্ট্যাটাস পরিবর্তন করা যায়নি।' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white/95 backdrop-blur-md p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-200 shadow-xs">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Roles &amp; Permissions
              </h1>
              <span className="bg-indigo-100 text-indigo-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-indigo-200">
                RBAC Access Control
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              প্রতিটি ফাংশনের জন্য আলাদা Create, Read, Update, Delete পারমিশন এবং এমপ্লয়ি লগইন অ্যাক্সেস নিয়ন্ত্রণ করুন।
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('ROLES')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'ROLES'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Roles &amp; CRUD Matrix ({roles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('USERS')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'USERS'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Employee Login Accounts ({users.length})
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between gap-3 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-xs font-medium">রোল ও পারমিশন লোড হচ্ছে...</p>
        </div>
      ) : activeTab === 'ROLES' ? (
        /* ==================== TAB 1: ROLES & CRUD MATRIX ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Roles List */}
          <div className="lg:col-span-4 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Employee Roles</h2>
                <p className="text-[11px] text-slate-500">সিলেক্ট করে পারমিশন সেট করুন</p>
              </div>
              {canCreate('settings.roles') && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leftIcon={Plus}
                  onClick={openCreateRoleModal}
                >
                  New Role
                </Button>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {roles.map((role) => {
                const isSelected = role.id === selectedRoleId;
                const isSuper = role.name === 'Super Admin';
                return (
                  <div
                    key={role.id}
                    onClick={() => handleSelectRole(role)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/80 border-l-4 border-l-indigo-600'
                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {role.name}
                          </span>
                          {isSuper && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                              Full Access
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {role.description || 'Custom permission role'}
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                            {role.userCount} User{role.userCount !== 1 ? 's' : ''}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 font-semibold text-indigo-700">
                            {isSuper ? 'All Permissions' : `${role.permissionKeys.length} Perms`}
                          </span>
                        </div>
                      </div>

                      {!isSuper && (
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canEdit('settings.roles') && (
                            <button
                              type="button"
                              onClick={() => openEditRoleModal(role)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                              title="Edit role name"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete('settings.roles') && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRole(role)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="Delete role"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Granular CRUD Permission Matrix */}
          <div className="lg:col-span-8 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            {selectedRole ? (
              <>
                <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black text-slate-900">
                        {selectedRole.name} — Module Permissions
                      </h2>
                      {isSelectedSuperAdmin && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          <Lock className="w-3 h-3" /> Unrestricted
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      শুধু টিক দেওয়া ফাংশন ও অ্যাকশনগুলোই এই রোলের ইউজার দেখতে ও ব্যবহার করতে পারবে।
                    </p>
                  </div>

                  {!isSelectedSuperAdmin && canEdit('settings.roles') && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={handleSelectAllPerms}
                        className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={handleReadOnlyAllPerms}
                        className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                      >
                        Read-Only All
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAllPerms}
                        className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                      >
                        Clear All
                      </button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        leftIcon={Save}
                        onClick={handleSavePermissions}
                        isLoading={savingPerms}
                      >
                        Save Permissions
                      </Button>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3 px-4 text-left min-w-[220px]">Function / Module</th>
                        <th className="py-3 px-3 text-center w-20">Read</th>
                        <th className="py-3 px-3 text-center w-20">Create</th>
                        <th className="py-3 px-3 text-center w-20">Update</th>
                        <th className="py-3 px-3 text-center w-20">Delete</th>
                        <th className="py-3 px-3 text-center w-16">All</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedModules.map(([groupName, mods]) => (
                        <React.Fragment key={groupName}>
                          <tr className="bg-slate-50 border-y border-slate-200">
                            <td
                              colSpan={6}
                              className="py-2 px-4 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700"
                            >
                              {groupName}
                            </td>
                          </tr>
                          {mods.map((mod) => {
                            const allKeys = mod.actions.map((a) => `${mod.key}.${a}`);
                            const hasAll =
                              isSelectedSuperAdmin ||
                              allKeys.every((k) => draftPerms.has(k));

                            return (
                              <tr
                                key={mod.key}
                                className="border-b border-slate-100 hover:bg-indigo-50/30 transition-colors"
                              >
                                <td className="py-2.5 px-4">
                                  <div className="font-bold text-slate-900">{mod.label}</div>
                                  <div className="text-[11px] text-slate-500">{mod.description}</div>
                                </td>

                                {(['view', 'create', 'edit', 'delete'] as CrudAction[]).map(
                                  (action) => {
                                    const supported = mod.actions.includes(action);
                                    const key = `${mod.key}.${action}`;
                                    const checked = isSelectedSuperAdmin || draftPerms.has(key);

                                    return (
                                      <td key={action} className="py-2.5 px-3 text-center">
                                        {supported ? (
                                          <label className="inline-flex items-center justify-center cursor-pointer">
                                            <input
                                              type="checkbox"
                                              checked={checked}
                                              disabled={isSelectedSuperAdmin || !canEdit('settings.roles')}
                                              onChange={() => handleToggleAction(mod, action)}
                                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-60"
                                            />
                                          </label>
                                        ) : (
                                          <span className="text-slate-300">—</span>
                                        )}
                                      </td>
                                    );
                                  }
                                )}

                                <td className="py-2.5 px-3 text-center">
                                  <button
                                    type="button"
                                    disabled={isSelectedSuperAdmin || !canEdit('settings.roles')}
                                    onClick={() => handleToggleModuleAll(mod)}
                                    className="p-1 text-slate-500 hover:text-indigo-600 disabled:opacity-40 cursor-pointer"
                                    title="Toggle all permissions for this module"
                                  >
                                    {hasAll ? (
                                      <CheckSquare className="w-4 h-4 text-indigo-600" />
                                    ) : (
                                      <Square className="w-4 h-4" />
                                    )}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>

                {!isSelectedSuperAdmin && canEdit('settings.roles') && (
                  <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Selected: <strong className="text-slate-900">{draftPerms.size}</strong> permission(s)
                    </span>
                    <Button
                      type="button"
                      variant="primary"
                      leftIcon={Save}
                      onClick={handleSavePermissions}
                      isLoading={savingPerms}
                    >
                      Save "{selectedRole.name}" Permissions
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="p-12 text-center text-slate-400 text-sm">
                বাম পাশ থেকে একটি রোল সিলেক্ট করুন।
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: EMPLOYEE LOGIN ACCOUNTS ==================== */
        <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900">
                Employee &amp; Admin Portal Login Accounts
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                এখান থেকে এমপ্লয়িদের জন্য লগইন ইমেইল, পাসওয়ার্ড ও রোল সেট করুন — সবাই একই লগইন পোর্টাল (<code className="bg-slate-200/70 px-1 rounded">/login</code>) থেকে লগইন করবে।
              </p>
            </div>

            {canCreate('settings.roles') && (
              <Button
                type="button"
                variant="primary"
                leftIcon={UserPlus}
                onClick={openCreateUserModal}
              >
                Create Employee Login
              </Button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 w-12 text-center">SL</th>
                  <th className="py-3 px-4">User / Employee Name</th>
                  <th className="py-3 px-4">Login Email</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4 text-center">Account Status</th>
                  <th className="py-3 px-4 text-center w-32">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {users.map((account, idx) => {
                  const isSelf = currentUser?.id === account.id;
                  return (
                    <tr key={account.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span>{account.name}</span>
                          {isSelf && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">{account.email}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            account.roleName === 'Super Admin'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          {account.roleName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          disabled={isSelf || !canEdit('settings.roles')}
                          onClick={() => handleToggleUserActive(account)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition cursor-pointer disabled:cursor-not-allowed ${
                            account.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          }`}
                          title={isSelf ? 'Cannot deactivate your own account' : 'Click to toggle active status'}
                        >
                          {account.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {canEdit('settings.roles') && (
                            <button
                              type="button"
                              onClick={() => openEditUserModal(account)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                              title="Edit account / change role / reset password"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete('settings.roles') && !isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(account)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Delete login account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== CREATE / EDIT ROLE MODAL ==================== */}
      {isRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-600" />
                {editingRole ? 'Edit Role' : 'Create New Employee Role'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRoleModalSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Role Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={roleNameInput}
                  onChange={(e) => setRoleNameInput(e.target.value)}
                  placeholder="e.g. Field Engineer, Accountant, Store Keeper"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={roleDescInput}
                  onChange={(e) => setRoleDescInput(e.target.value)}
                  placeholder="Describe what responsibilities this role covers..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsRoleModalOpen(false)}
                  disabled={roleSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={roleSubmitting}>
                  {editingRole ? 'Update Role' : 'Create Role'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== CREATE / EDIT USER ACCOUNT MODAL ==================== */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-600" />
                {editingUser ? 'Edit User Login Account' : 'Create Employee Portal Login'}
              </h3>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUserModalSubmit} className="p-6 space-y-4">
              {!editingUser && employees.length > 0 && (
                <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl">
                  <label className="block text-[11px] font-bold text-indigo-800 uppercase tracking-wider mb-1">
                    Quick-Fill from Employee Directory (Optional)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => handleQuickFillEmployee(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Select Employee to auto-fill Name &amp; Email...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.employeeId}) — {emp.designation}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={userNameInput}
                    onChange={(e) => setUserNameInput(e.target.value)}
                    placeholder="e.g. Md. Tanvir Ahmed"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Login Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={userEmailInput}
                    onChange={(e) => setUserEmailInput(e.target.value)}
                    placeholder="employee@company.com"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    {editingUser ? 'New Password (Leave blank to keep)' : 'Password *'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!editingUser}
                      minLength={6}
                      value={userPasswordInput}
                      onChange={(e) => setUserPasswordInput(e.target.value)}
                      placeholder={editingUser ? '••••••••' : 'Minimum 6 characters'}
                      className="w-full pl-3 pr-9 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Assign Role <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={userRoleIdInput}
                    onChange={(e) => setUserRoleIdInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    <option value="">Select Role...</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.name === 'Super Admin' ? 'All' : `${r.permissionKeys.length} perms`})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={userActiveInput}
                  onChange={(e) => setUserActiveInput(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Account Active (ইউজার পোর্টালে লগইন করতে পারবে)
              </label>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsUserModalOpen(false)}
                  disabled={userSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={userSubmitting}>
                  {editingUser ? 'Save Changes' : 'Create Login Account'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
