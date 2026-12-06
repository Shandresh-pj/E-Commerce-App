import { getAsyncData, setAsyncData } from './storage';
import { getData } from '../services/main-service';

export interface RolePermissionItem {
  id: number;
  role_id?: number;
  permission_id?: number;
  status?: string;
  canApprove?: boolean;
  permission?: {
    id: number;
    action: string;
    menu_id: number;
    menu?: {
      id: number;
      name: string;
      path: string;
      icon?: string;
      appIcon?: string;
      isActive?: boolean;
    };
  };
  menu?: {
    id: number;
    name: string;
    path: string;
    icon?: string;
    appIcon?: string;
  };
  action?: string;
}

/**
 * Fetches and caches role permissions for the current user
 */
export const fetchUserRolePermissions = async (
  overrideRoleId?: number,
  overrideUserId?: number,
): Promise<RolePermissionItem[]> => {
  try {
    const stored = await getAsyncData('user');
    const userObj = stored?.user || stored || {};
    const roleId =
      overrideRoleId ??
      userObj?.roleId ??
      userObj?.role_id ??
      (userObj?.userType === 'Customer' ||
      userObj?.role === 'Customer' ||
      !userObj?.roleId
        ? 8
        : userObj?.roleId);

    const userId = overrideUserId ?? userObj?.id ?? userObj?.Id ?? userObj?._id;

    let response: any = null;

    // 1. Try global with user_id
    if (userId) {
      try {
        response = await getData(
          `/role-access?level=global&role_id=${roleId}&user_id=${userId}`,
        );
      } catch {
        // Fallback to role_id only
      }
    }

    // 2. Try global with role_id
    if (!response || !response.data) {
      try {
        response = await getData(`/role-access?level=global&role_id=${roleId}`);
      } catch {
        // Fallback to role_id query
      }
    }

    // 3. Try standard role_id
    if (!response || !response.data) {
      try {
        response = await getData(`/role-access?role_id=${roleId}`);
      } catch {
        // Fallback to role/:id
      }
    }

    // 4. Try /role-access/role/:id
    if (!response || !response.data) {
      try {
        response = await getData(`/role-access/role/${roleId}`);
      } catch {
        // Fallback to /auth/me/permissions
      }
    }

    const data =
      response?.data?.data ||
      response?.data?.permissions ||
      response?.data ||
      [];
    if (Array.isArray(data) && data.length > 0) {
      await setAsyncData('role_permissions', data);
      return data;
    }

    const cached = await getAsyncData('role_permissions');
    return Array.isArray(cached) ? cached : [];
  } catch {
    const cached = await getAsyncData('role_permissions');
    return Array.isArray(cached) ? cached : [];
  }
};

/**
 * Checks if a specific menu / path has READ permission in the given permissions list
 */
export const hasMenuPermission = (
  permissions: RolePermissionItem[] | null | undefined,
  menuNameOrPath: string,
  action: string = 'READ',
): boolean => {
  if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
    // If no permissions loaded yet, default to allowing unless explicitly known
    return true;
  }

  const target = menuNameOrPath.toLowerCase().trim().replace(/^\/+/, '');
  const actTarget = action.toUpperCase();

  return permissions.some(item => {
    const menu = item.permission?.menu || item.menu;
    if (!menu) return false;

    const mName = (menu.name || '').toLowerCase().trim();
    const mPath = (menu.path || '').toLowerCase().trim().replace(/^\/+/, '');

    const isMenuMatch =
      mName === target ||
      mPath === target ||
      mName.includes(target) ||
      target.includes(mName);

    if (!isMenuMatch) return false;

    // Check action
    const itemAction = (
      item.permission?.action ||
      item.action ||
      'READ'
    ).toUpperCase();
    if (itemAction === 'ALL' || itemAction === '*' || itemAction === 'FULL')
      return true;

    return (
      itemAction === actTarget ||
      (actTarget === 'READ' && itemAction === 'READ')
    );
  });
};
