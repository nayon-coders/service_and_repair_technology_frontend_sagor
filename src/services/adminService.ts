import { apiClient } from './api';
import { ApiResponse } from '../types';
import { PermissionModuleDef } from '../config/permissions';

export interface RolePermissionItem {
  id: string;
  key: string;
  name: string;
  description?: string | null;
}

export interface RoleDetail {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  userCount: number;
  permissions: RolePermissionItem[];
  permissionKeys: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  roleId: string | null;
  roleName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRolePayload {
  name: string;
  description?: string;
  permissionKeys?: string[];
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
  isActive?: boolean;
  permissionKeys?: string[];
}

export interface CreateUserAccountPayload {
  name: string;
  email: string;
  password: string;
  roleId: string;
  isActive?: boolean;
}

export interface UpdateUserAccountPayload {
  name?: string;
  email?: string;
  password?: string;
  roleId?: string;
  isActive?: boolean;
}

// Roles & Permissions API
export const fetchAdminRoles = async (): Promise<RoleDetail[]> => {
  const res = await apiClient.get<ApiResponse<RoleDetail[]>>('/admin/roles');
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to fetch roles');
  }
  return res.data.data;
};

export const createAdminRole = async (payload: CreateRolePayload): Promise<RoleDetail> => {
  const res = await apiClient.post<ApiResponse<RoleDetail>>('/admin/roles', payload);
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to create role');
  }
  return res.data.data;
};

export const updateAdminRole = async (
  id: string,
  payload: UpdateRolePayload
): Promise<RoleDetail> => {
  const res = await apiClient.put<ApiResponse<RoleDetail>>(`/admin/roles/${id}`, payload);
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to update role');
  }
  return res.data.data;
};

export const deleteAdminRole = async (id: string): Promise<void> => {
  const res = await apiClient.delete<ApiResponse<null>>(`/admin/roles/${id}`);
  if (!res.data.success) {
    throw new Error(res.data.message || 'Failed to delete role');
  }
};

export const fetchAdminPermissions = async (): Promise<{
  permissions: RolePermissionItem[];
  modules: PermissionModuleDef[];
}> => {
  const res = await apiClient.get<
    ApiResponse<{ permissions: RolePermissionItem[]; modules: PermissionModuleDef[] }>
  >('/admin/permissions');
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to fetch permissions');
  }
  return res.data.data;
};

// User / Employee Login Accounts API
export const fetchAdminUsers = async (): Promise<AdminUserAccount[]> => {
  const res = await apiClient.get<ApiResponse<AdminUserAccount[]>>('/admin/users');
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to fetch user accounts');
  }
  return res.data.data;
};

export const createAdminUser = async (
  payload: CreateUserAccountPayload
): Promise<AdminUserAccount> => {
  const res = await apiClient.post<ApiResponse<AdminUserAccount>>('/admin/users', payload);
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to create user login account');
  }
  return res.data.data;
};

export const updateAdminUser = async (
  id: string,
  payload: UpdateUserAccountPayload
): Promise<AdminUserAccount> => {
  const res = await apiClient.put<ApiResponse<AdminUserAccount>>(`/admin/users/${id}`, payload);
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to update user account');
  }
  return res.data.data;
};

export const deleteAdminUser = async (id: string): Promise<void> => {
  const res = await apiClient.delete<ApiResponse<null>>(`/admin/users/${id}`);
  if (!res.data.success) {
    throw new Error(res.data.message || 'Failed to delete user account');
  }
};
