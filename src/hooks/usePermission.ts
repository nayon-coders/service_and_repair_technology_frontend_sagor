import { useCallback, useMemo } from 'react';
import { useAuth } from './useAuth';
import { PERMISSION_MODULES } from '../config/permissions';
import { User } from '../types';

export const checkUserHasPermission = (
  user: User | null | undefined,
  permissionKey: string
): boolean => {
  if (!user) return false;
  if (
    user.role === 'Super Admin' ||
    user.role === 'SUPER_ADMIN' ||
    (user.permissions && user.permissions.includes('*'))
  ) {
    return true;
  }
  return Boolean(user.permissions && user.permissions.includes(permissionKey));
};

export const checkUserHasAnyPermission = (
  user: User | null | undefined,
  permissionKeys: string[]
): boolean => {
  if (!user) return false;
  if (
    user.role === 'Super Admin' ||
    user.role === 'SUPER_ADMIN' ||
    (user.permissions && user.permissions.includes('*'))
  ) {
    return true;
  }
  const perms = user.permissions || [];
  return permissionKeys.some((k) => perms.includes(k));
};

export const checkUserHasModuleAccess = (
  user: User | null | undefined,
  moduleKey: string
): boolean => {
  return checkUserHasAnyPermission(user, [
    `${moduleKey}.view`,
    `${moduleKey}.create`,
    `${moduleKey}.edit`,
    `${moduleKey}.delete`,
  ]);
};

export const findFirstPermittedRoute = (user: User | null | undefined): string | null => {
  if (!user) return null;
  for (const mod of PERMISSION_MODULES) {
    if (checkUserHasModuleAccess(user, mod.key)) {
      return mod.route;
    }
  }
  return null;
};

export const usePermission = () => {
  const { user } = useAuth();

  const isSuperAdmin = useMemo(() => {
    if (!user) return false;
    return (
      user.role === 'Super Admin' ||
      user.role === 'SUPER_ADMIN' ||
      Boolean(user.permissions?.includes('*'))
    );
  }, [user]);

  const hasPermission = useCallback(
    (key: string) => checkUserHasPermission(user, key),
    [user]
  );

  const hasAnyPermission = useCallback(
    (keys: string[]) => checkUserHasAnyPermission(user, keys),
    [user]
  );

  const canView = useCallback(
    (moduleKey: string) => checkUserHasPermission(user, `${moduleKey}.view`),
    [user]
  );

  const canCreate = useCallback(
    (moduleKey: string) => checkUserHasPermission(user, `${moduleKey}.create`),
    [user]
  );

  const canEdit = useCallback(
    (moduleKey: string) => checkUserHasPermission(user, `${moduleKey}.edit`),
    [user]
  );

  const canDelete = useCallback(
    (moduleKey: string) => checkUserHasPermission(user, `${moduleKey}.delete`),
    [user]
  );

  const getFirstPermittedRoute = useCallback(
    () => findFirstPermittedRoute(user),
    [user]
  );

  return {
    isSuperAdmin,
    hasPermission,
    hasAnyPermission,
    canView,
    canCreate,
    canEdit,
    canDelete,
    getFirstPermittedRoute,
  };
};
