import React, { useState, useEffect, useCallback, ReactNode } from 'react';
import { NavItem, navigationConfig } from '../config/navigation';
import { NavigationContext } from './navigationContextDef';
import { fetchUserNavigation } from '../services/navigationService';
import { ApiNavigationMenuItem, User } from '../types';
import { getNavigationIcon } from '../utils/iconMap';
import { useAuth } from '../hooks/useAuth';
import { checkUserHasPermission, checkUserHasModuleAccess } from '../hooks/usePermission';

/**
 * Strictly filter a navigation tree by the logged-in user's permissions.
 * Empty parent folders are pruned completely so users NEVER see menus they lack access to.
 */
const filterNavByPermissions = (items: NavItem[], user: User | null): NavItem[] => {
  if (!user) return [];

  const filtered: NavItem[] = [];
  for (const item of items) {
    const isFolder = !item.href;
    if (isFolder) {
      const permittedChildren = item.children
        ? filterNavByPermissions(item.children, user)
        : [];
      if (permittedChildren.length > 0) {
        filtered.push({
          ...item,
          children: permittedChildren,
        });
      }
    } else {
      const perm = item.requiredPermission;
      const canAccess = !perm
        ? true
        : perm.endsWith('.view')
          ? checkUserHasModuleAccess(user, perm.slice(0, -5))
          : checkUserHasPermission(user, perm);
      if (canAccess) {
        filtered.push({
          ...item,
          children: undefined,
        });
      }
    }
  }
  return filtered;
};

export const NavigationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [navItems, setNavItems] = useState<NavItem[]>(() =>
    filterNavByPermissions(navigationConfig, user)
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Transform recursive API items to NavItem format with Lucide icons
  const transformApiMenu = useCallback((items: ApiNavigationMenuItem[]): NavItem[] => {
    return items.map((item) => ({
      id: item.key,
      title: item.title,
      href: item.path || undefined,
      icon: getNavigationIcon(item.icon),
      requiredPermission: item.requiredPermission || undefined,
      children:
        item.children && item.children.length > 0
          ? transformApiMenu(item.children)
          : undefined,
    }));
  }, []);

  // Merge permitted static navigationConfig into permitted dynamic items and enforce exact ordering
  const mergeMenus = (dynamicItems: NavItem[], permittedStatic: NavItem[]): NavItem[] => {
    const result = [...dynamicItems];
    for (const staticItem of permittedStatic) {
      const matchIndex = result.findIndex((d) => d.id === staticItem.id);
      if (matchIndex === -1) {
        result.push(staticItem);
      } else if (staticItem.children && staticItem.children.length > 0) {
        result[matchIndex] = {
          ...result[matchIndex],
          children: mergeMenus(result[matchIndex].children || [], staticItem.children),
        };
      }
    }

    // Sort matching staticItems order to guarantee exact serial across all menus and submenus
    const orderMap = new Map<string, number>();
    permittedStatic.forEach((it, index) => orderMap.set(it.id, index));

    return result.sort((a, b) => {
      const orderA = orderMap.has(a.id) ? orderMap.get(a.id)! : 999;
      const orderB = orderMap.has(b.id) ? orderMap.get(b.id)! : 999;
      return orderA - orderB;
    });
  };

  const loadNavigation = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setNavItems([]);
      setIsLoading(false);
      return;
    }

    const permittedStatic = filterNavByPermissions(navigationConfig, user);

    setIsLoading(true);
    setError(null);
    try {
      const apiItems = await fetchUserNavigation();
      if (apiItems && apiItems.length > 0) {
        const transformed = filterNavByPermissions(transformApiMenu(apiItems), user);
        const merged = mergeMenus(transformed, permittedStatic);
        setNavItems(merged);
      } else {
        setNavItems(permittedStatic);
      }
    } catch (err: unknown) {
      console.warn('Could not load dynamic navigation from backend, using permission-filtered fallback:', err);
      setNavItems(permittedStatic);
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user, transformApiMenu]);

  useEffect(() => {
    loadNavigation();
  }, [loadNavigation]);

  return (
    <NavigationContext.Provider
      value={{
        navItems,
        isLoading,
        error,
        refreshNavigation: loadNavigation,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};
