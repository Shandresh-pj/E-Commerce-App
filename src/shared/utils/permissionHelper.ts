import { getAsyncData, setAsyncData } from './storage';
import { getData } from '../services/main-service';
import { SecureStorageService } from '../../services/security/secureStorage';

export interface RolePermissionItem {
  id: number;
  role_id?: number;
  permission_id?: number;
  status?: string;
  is_allowed?: boolean;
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
    isActive?: boolean;
  };
  action?: string;
}

export type PermissionEntry = RolePermissionItem | 'FULL_ACCESS' | string;

export type AccessControlStep = 'AUTH' | 'ROLE' | 'PERMISSION';

export interface AccessCheckResult {
  allowed: boolean;
  step: AccessControlStep;
  code:
    | 'GRANTED'
    | 'AUTH_REQUIRED'
    | 'ROLE_RESTRICTED'
    | 'PERMISSION_DENIED';
  reason?: string;
  role?: string;
  permissions?: PermissionEntry[];
}

export type PermissionUpdateListener = (permissions: PermissionEntry[]) => void;

const permissionListeners = new Set<PermissionUpdateListener>();
let memoryPermissions: PermissionEntry[] | null = null;

export const emitPermissionUpdate = (permissions: PermissionEntry[]) => {
  memoryPermissions = permissions;
  permissionListeners.forEach(listener => {
    try {
      listener(permissions);
    } catch {
      // ignore listener error
    }
  });
};

export const subscribePermissionUpdates = (
  listener: PermissionUpdateListener,
): (() => void) => {
  permissionListeners.add(listener);
  return () => {
    permissionListeners.delete(listener);
  };
};

export const getCachedPermissions = (): PermissionEntry[] =>
  memoryPermissions || [];

export const clearCachedPermissions = async (): Promise<void> => {
  memoryPermissions = null;
  await setAsyncData('role_permissions', []);
  emitPermissionUpdate([]);
};

const normalizeModuleToken = (val: string): string => {
  const clean = String(val || '')
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '');
  if (!clean) return '';
  if (clean.endsWith('ies') && clean.length > 4) {
    return clean.replace(/ies$/, 'y');
  }
  if (clean.endsWith('es') && clean.length > 4) {
    return clean.replace(/es$/, '');
  }
  if (clean.endsWith('s') && clean.length > 3) {
    return clean.replace(/s$/, '');
  }
  return clean;
};

const doesMenuMatch = (menu: any, targetRaw: string): boolean => {
  const target = targetRaw.toLowerCase().trim().replace(/^\/+|\/+$/g, '');
  if (!target || !menu) return false;

  const mName = String(menu.name || '')
    .toLowerCase()
    .trim();
  const mPath = String(menu.path || '')
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '');

  const normTarget = normalizeModuleToken(target);
  const normName = normalizeModuleToken(mName);
  const normPath = normalizeModuleToken(mPath);

  return Boolean(
    (mName &&
      (mName === target ||
        normName === normTarget ||
        mName.includes(target) ||
        target.includes(mName))) ||
      (mPath &&
        (mPath === target ||
          normPath === normTarget ||
          mPath.includes(target) ||
          target.includes(mPath))),
  );
};

const isActionPermitted = (
  rawItemAction: string | undefined,
  requiredAction: string,
  canApprove?: boolean,
): boolean => {
  const reqUpper = String(requiredAction || 'READ').toUpperCase().trim();
  const actUpper = String(rawItemAction || 'READ').toUpperCase().trim();

  if (actUpper === 'ALL' || actUpper === '*' || actUpper === 'FULL') {
    return true;
  }
  if (actUpper === reqUpper) {
    return true;
  }
  if (
    reqUpper === 'READ' &&
    (actUpper === 'VIEW' || actUpper === 'LIST' || actUpper === 'GET')
  ) {
    return true;
  }
  if (
    (reqUpper === 'WRITE' || reqUpper === 'CREATE' || reqUpper === 'UPDATE') &&
    actUpper === 'WRITE'
  ) {
    return true;
  }
  if (reqUpper === 'APPROVE' && Boolean(canApprove)) {
    return true;
  }
  return false;
};

const isEntryActiveAndAllowed = (item: RolePermissionItem): boolean => {
  if (!item || typeof item !== 'object') return false;
  if (item.is_allowed === false) return false;

  const statusLower = String(item.status || '').toLowerCase().trim();
  if (
    statusLower === 'inactive' ||
    statusLower === 'suspended' ||
    statusLower === 'revoked' ||
    statusLower === 'denied'
  ) {
    return false;
  }

  const menu = item.permission?.menu || item.menu;
  if (menu && menu.isActive === false) return false;

  return true;
};

/**
 * Fetches and caches role permissions for the current user.
 * Prioritizes `/auth/me/permissions` (live scope-resolved RBAC), then falls back
 * to `/role-access` scope endpoints for legacy or role-preview lookups.
 */
export const fetchUserRolePermissions = async (
  overrideRoleId?: number,
  overrideUserId?: number,
): Promise<PermissionEntry[]> => {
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
    let gotServerResponse = false;

    // 0. Live scope-resolved endpoint (/auth/me/permissions) for the current user
    if (overrideRoleId == null && overrideUserId == null) {
      try {
        const meRes: any = await getData('/auth/me/permissions');
        if (meRes && meRes.status >= 200 && meRes.status < 300 && meRes.data) {
          gotServerResponse = true;
          const mePerms = meRes.data?.permissions ?? meRes.data?.data?.permissions;
          if (meRes.data?.isSuperAdmin === true || mePerms?.includes?.('FULL_ACCESS')) {
            const full: PermissionEntry[] = ['FULL_ACCESS'];
            await setAsyncData('role_permissions', full);
            emitPermissionUpdate(full);
            return full;
          }
          if (Array.isArray(mePerms) && mePerms.length > 0) {
            await setAsyncData('role_permissions', mePerms);
            emitPermissionUpdate(mePerms);
            return mePerms;
          }
        }
      } catch {
        // Fallback to /role-access endpoints
      }
    }

    // 1. Try global with user_id
    if (userId) {
      try {
        response = await getData(
          `/role-access?level=global&role_id=${roleId}&user_id=${userId}`,
        );
        if (response && response.status >= 200 && response.status < 300) {
          gotServerResponse = true;
        }
      } catch {
        // Fallback to role_id only
      }
    }

    // 2. Try global with role_id
    const firstList =
      response?.data?.data || response?.data?.permissions || response?.data;
    if (!Array.isArray(firstList) || firstList.length === 0) {
      try {
        response = await getData(`/role-access?level=global&role_id=${roleId}`);
        if (response && response.status >= 200 && response.status < 300) {
          gotServerResponse = true;
        }
      } catch {
        // Fallback to role_id query
      }
    }

    // 3. Try standard role_id
    const secondList =
      response?.data?.data || response?.data?.permissions || response?.data;
    if (!Array.isArray(secondList) || secondList.length === 0) {
      try {
        response = await getData(`/role-access?role_id=${roleId}`);
        if (response && response.status >= 200 && response.status < 300) {
          gotServerResponse = true;
        }
      } catch {
        // Fallback to role/:id
      }
    }

    // 4. Try /role-access/role/:id
    const thirdList =
      response?.data?.data || response?.data?.permissions || response?.data;
    if (!Array.isArray(thirdList) || thirdList.length === 0) {
      try {
        response = await getData(`/role-access/role/${roleId}`);
        if (response && response.status >= 200 && response.status < 300) {
          gotServerResponse = true;
        }
      } catch {
        // Exhausted live fallbacks
      }
    }

    const data =
      response?.data?.data ||
      response?.data?.permissions ||
      response?.data ||
      [];
    if (Array.isArray(data) && data.length > 0) {
      await setAsyncData('role_permissions', data);
      emitPermissionUpdate(data);
      return data;
    }

    if (gotServerResponse) {
      await setAsyncData('role_permissions', []);
      emitPermissionUpdate([]);
      return [];
    }

    const cached = await getAsyncData('role_permissions');
    const resolvedCached = Array.isArray(cached) ? cached : [];
    memoryPermissions = resolvedCached;
    return resolvedCached;
  } catch {
    const cached = await getAsyncData('role_permissions');
    const resolvedCached = Array.isArray(cached) ? cached : [];
    memoryPermissions = resolvedCached;
    return resolvedCached;
  }
};

/**
 * Checks if a specific menu / path has permission in the given permissions list.
 */
export const hasMenuPermission = (
  permissions: PermissionEntry[] | null | undefined,
  menuNameOrPath: string,
  action: string = 'READ',
): boolean => {
  if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
    // If no RBAC rules are configured/loaded yet, default allow
    return true;
  }

  if (permissions.some(p => p === 'FULL_ACCESS' || p === '*')) {
    return true;
  }

  const target = String(menuNameOrPath || '')
    .toLowerCase()
    .trim()
    .replace(/^\/+/, '');
  if (!target) return true;

  const objectPerms = permissions.filter(
    (item): item is RolePermissionItem => Boolean(item && typeof item === 'object'),
  );
  if (objectPerms.length === 0) return true;

  const matchingEntries = objectPerms.filter(item => {
    const menu = item.permission?.menu || item.menu;
    return doesMenuMatch(menu, target);
  });

  if (matchingEntries.length === 0) {
    // RBAC rules exist for this user, and this module is not in granted entries
    return false;
  }

  const allowedMatch = matchingEntries.some(item => {
    if (!isEntryActiveAndAllowed(item)) return false;
    const itemAction = item.permission?.action || item.action || 'READ';
    return isActionPermitted(itemAction, action, item.canApprove);
  });

  return allowedMatch;
};

/**
 * Resolves the normalized role string from stored session payload.
 */
export const resolveUserRoleLabel = (userObj: any): string => {
  const target = userObj?.user || userObj || {};
  if (target?.isSuperAdmin) return 'SuperAdmin';
  if (typeof target?.role === 'string' && target.role.trim()) {
    return target.role.trim();
  }
  if (Array.isArray(target?.roles) && target.roles.length > 0) {
    const first = target.roles[0];
    const rName = first?.role || first?.name;
    if (typeof rName === 'string' && rName.trim()) return rName.trim();
  }
  if (typeof target?.userType === 'string' && target.userType.trim()) {
    return target.userType.trim();
  }
  if (typeof target?.user_type === 'string' && target.user_type.trim()) {
    return target.user_type.trim();
  }
  return 'Customer';
};

export const hasAuthenticatedSession = async (): Promise<boolean> => {
  const [storedUser, storageToken, secureToken] = await Promise.all([
    getAsyncData('user'),
    getAsyncData('authToken'),
    SecureStorageService.getAuthToken().catch(() => null),
  ]);
  const userObj = storedUser?.user || storedUser || null;
  return Boolean(
    (typeof storageToken === 'string' && storageToken.trim()) ||
      (typeof secureToken === 'string' && secureToken.trim()) ||
      (userObj &&
        (userObj.id || userObj.Id || userObj._id || userObj.email || userObj.phone)),
  );
};

export const ensureLoggedInOrRedirect = async (
  navigation: any,
  redirectTo?: string,
  redirectParams?: Record<string, any>,
): Promise<boolean> => {
  const loggedIn = await hasAuthenticatedSession();
  if (loggedIn) return true;
  navigation?.navigate?.('Login', {
    ...(redirectTo ? { redirectTo } : {}),
    ...(redirectParams ? { redirectParams } : {}),
  });
  return false;
};

/**
 * Step-by-step client application access control verification:
 *   Step 1 (AUTH): Verifies session/token when `requireAuth` is true.
 *   Step 2 (ROLE): Verifies user role (SuperAdmin passes role gate, optional role allowlist checked).
 *   Step 3 (PERMISSION): Verifies RBAC module & action permission from live/cached permissions.
 */
export const authorizeClientFlow = async (
  moduleNameOrPath: string,
  action: 'READ' | 'CREATE' | 'UPDATE' | 'DELETE' | 'WRITE' | 'ALL' = 'READ',
  options?: {
    requireAuth?: boolean;
    allowedRoles?: string[];
    refreshIfMissing?: boolean;
  },
): Promise<AccessCheckResult> => {
  const requireAuth = options?.requireAuth !== false;

  // Step 1: Authentication / Token check
  const hasSession = await hasAuthenticatedSession();
  const storedUser = requireAuth && hasSession ? await getAsyncData('user') : await getAsyncData('user');
  const userObj = storedUser?.user || storedUser || null;

  if (requireAuth && !hasSession) {
    return {
      allowed: false,
      step: 'AUTH',
      code: 'AUTH_REQUIRED',
      reason: `Please sign in to access ${moduleNameOrPath}.`,
    };
  }

  // Step 2: Role verification
  const roleLabel = resolveUserRoleLabel(userObj);
  const roleLower = roleLabel.toLowerCase();
  const isSuperAdmin =
    Boolean(userObj?.isSuperAdmin) ||
    roleLower === 'superadmin' ||
    roleLower === 'super_admin' ||
    roleLower === 'super admin';

  if (
    !isSuperAdmin &&
    Array.isArray(options?.allowedRoles) &&
    options!.allowedRoles!.length > 0
  ) {
    const allowedSet = new Set(
      options!.allowedRoles!.map(r => r.toLowerCase().trim()),
    );
    if (!allowedSet.has(roleLower)) {
      return {
        allowed: false,
        step: 'ROLE',
        code: 'ROLE_RESTRICTED',
        role: roleLabel,
        reason: `Role "${roleLabel}" is restricted from ${moduleNameOrPath}.`,
      };
    }
  }

  // Step 3: Module & Action RBAC permission check
  let permissions: PermissionEntry[] = [];
  if (memoryPermissions && memoryPermissions.length > 0) {
    permissions = memoryPermissions;
  } else {
    const cached = await getAsyncData('role_permissions');
    permissions = Array.isArray(cached) ? cached : [];
  }

  if (permissions.length === 0 && hasSession && options?.refreshIfMissing) {
    permissions = await fetchUserRolePermissions();
  }

  const roleId = Number(
    userObj?.role_id ?? userObj?.roleId ?? userObj?.RoleId ?? 0,
  );
  const isCustomerRole =
    roleLower === 'customer' || roleLower === 'user' || roleId === 8;
  const targetModule = String(moduleNameOrPath || '')
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '');
  const CUSTOMER_SELF_SERVICE_MODULES = new Set([
    'cart',
    'orders',
    'wishlist',
    'addresses',
    'profile',
  ]);
  const hasExplicitRuleForModule =
    Array.isArray(permissions) &&
    permissions
      .filter((item): item is RolePermissionItem =>
        Boolean(item && typeof item === 'object'),
      )
      .some(item => doesMenuMatch(item.permission?.menu || item.menu, targetModule));

  // Storefront self-service modules (Cart, Orders, Wishlist, Addresses, Profile) are
  // allowed for Customers unless an explicit RBAC rule on that module restricts them.
  const permitted = isSuperAdmin
    ? true
    : hasMenuPermission(permissions, moduleNameOrPath, action) ||
      (isCustomerRole &&
        CUSTOMER_SELF_SERVICE_MODULES.has(targetModule) &&
        !hasExplicitRuleForModule);

  if (!permitted) {
    return {
      allowed: false,
      step: 'PERMISSION',
      code: 'PERMISSION_DENIED',
      role: roleLabel,
      permissions,
      reason: `Access denied for ${moduleNameOrPath} (${action}).`,
    };
  }

  return {
    allowed: true,
    step: 'PERMISSION',
    code: 'GRANTED',
    role: roleLabel,
    permissions,
  };
};
