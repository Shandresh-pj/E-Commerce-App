import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getAsyncData,
  removeAsyncDataKey,
  setAsyncData,
} from '../utils/storage';
import { SecureStorageService } from '../../services/security/secureStorage';

export const CUSTOMER_USER_TYPE = 'Customer';
export const MANUAL_LOGOUT_POLICY = 'manual-logout-only';

export type LogoutReason = 'manual' | 'auto';

const NON_CUSTOMER_ROLES = new Set([
  'admin',
  'employee',
  'staff',
  'manager',
  'rider',
  'delivery',
  'vendor',
  'superadmin',
]);

export function getResolvedUserType(userLike?: any): string {
  if (!userLike || typeof userLike !== 'object') return '';
  const inner =
    userLike.user && typeof userLike.user === 'object'
      ? userLike.user
      : userLike;
  const rawType =
    inner.userType ??
    inner.UserType ??
    inner.user_type ??
    userLike.userType ??
    userLike.UserType ??
    userLike.user_type ??
    inner.role ??
    inner.roleName ??
    userLike.role ??
    userLike.roleName ??
    '';
  return typeof rawType === 'string'
    ? rawType.trim()
    : String(rawType || '').trim();
}

export function isCustomerUser(userLike?: any): boolean {
  if (!userLike || typeof userLike !== 'object') return false;
  if (Object.keys(userLike).length === 0) return false;

  const inner =
    userLike.user && typeof userLike.user === 'object'
      ? userLike.user
      : userLike;
  const policy = inner.sessionPolicy ?? userLike.sessionPolicy;
  if (policy === MANUAL_LOGOUT_POLICY) return true;

  const resolvedType = getResolvedUserType(userLike).toLowerCase();
  if (resolvedType) {
    if (NON_CUSTOMER_ROLES.has(resolvedType)) return false;
    return resolvedType === 'customer';
  }

  const roleId =
    inner.roleId ?? inner.role_id ?? userLike.roleId ?? userLike.role_id;
  if (roleId !== undefined && roleId !== null) {
    return Number(roleId) === 8;
  }

  return false;
}

export interface ExtractedAuthPayload {
  status: number;
  rawData: any;
  body: any;
  user: any | null;
  accessToken: string | null;
  refreshToken: string | null;
  message: string;
  registered: boolean;
  userType: string;
  expiresIn: string | number | null;
}

export function extractAuthPayload(
  response: any,
  fallbackEmail?: string,
  defaultUserType: string = CUSTOMER_USER_TYPE,
): ExtractedAuthPayload {
  const status = response?.status ?? 200;
  const rawData = response?.data ?? {};
  const body =
    rawData?.response && typeof rawData.response === 'object'
      ? rawData.response
      : rawData;

  const headerAuth =
    response?.headers?.authorization ??
    response?.headers?.Authorization ??
    response?.headers?.['x-auth-token'];
  const headerToken =
    typeof headerAuth === 'string'
      ? headerAuth.replace(/^Bearer\s+/i, '').trim()
      : null;

  const rawToken =
    body?.token ??
    body?.accessToken ??
    body?.access_token ??
    body?.jwt ??
    body?.data?.token ??
    body?.data?.accessToken ??
    body?.data?.access_token ??
    body?.tokens?.accessToken ??
    body?.tokens?.token ??
    rawData?.token ??
    rawData?.accessToken ??
    rawData?.access_token ??
    headerToken ??
    null;

  const accessToken =
    typeof rawToken === 'string' && rawToken.trim().length > 0
      ? rawToken.replace(/^Bearer\s+/i, '').trim()
      : null;

  const rawRefresh =
    body?.refreshToken ??
    body?.refresh_token ??
    body?.data?.refreshToken ??
    body?.data?.refresh_token ??
    body?.tokens?.refreshToken ??
    rawData?.refreshToken ??
    null;

  const refreshToken =
    typeof rawRefresh === 'string' && rawRefresh.trim().length > 0
      ? rawRefresh.trim()
      : null;

  const candidateUser =
    body?.user ??
    body?.customer ??
    body?.data?.user ??
    body?.data?.customer ??
    (body?.data && typeof body.data === 'object' && !Array.isArray(body.data)
      ? body.data
      : null) ??
    (body && typeof body === 'object' && !Array.isArray(body) ? body : null);

  const message =
    typeof body?.message === 'string'
      ? body.message
      : typeof rawData?.message === 'string'
      ? rawData.message
      : typeof body?.msg === 'string'
      ? body.msg
      : '';

  const explicitReg =
    body?.registered ??
    body?.isRegistered ??
    body?.is_registered ??
    body?.exists ??
    body?.isExist ??
    body?.found ??
    body?.data?.registered ??
    body?.data?.isRegistered ??
    body?.data?.exists ??
    rawData?.registered ??
    rawData?.exists;

  const hasUserIdentity = Boolean(
    candidateUser &&
      typeof candidateUser === 'object' &&
      (candidateUser.id ||
        candidateUser.Id ||
        candidateUser._id ||
        candidateUser.userId ||
        (explicitReg !== false && candidateUser.email && candidateUser.name)),
  );

  const registered =
    typeof explicitReg === 'boolean'
      ? explicitReg
      : Boolean(accessToken || hasUserIdentity);

  const resolvedUserType =
    getResolvedUserType(candidateUser) ||
    getResolvedUserType(body) ||
    defaultUserType;

  const user =
    candidateUser && typeof candidateUser === 'object'
      ? {
          ...candidateUser,
          email:
            candidateUser.email || candidateUser.Email || fallbackEmail || '',
          userType: resolvedUserType,
        }
      : fallbackEmail
      ? { email: fallbackEmail, userType: resolvedUserType }
      : null;

  const expiresIn =
    body?.expiresIn ??
    body?.expires_in ??
    body?.data?.expiresIn ??
    rawData?.expiresIn ??
    null;

  return {
    status,
    rawData,
    body,
    user,
    accessToken,
    refreshToken,
    message,
    registered,
    userType: resolvedUserType,
    expiresIn,
  };
}

export async function persistCustomerSession(params: {
  user?: any;
  accessToken?: string | null;
  refreshToken?: string | null;
  fallbackEmail?: string;
}): Promise<any> {
  const { user, accessToken, refreshToken, fallbackEmail } = params;
  const baseUser = user && typeof user === 'object' ? { ...user } : {};
  // Strip raw credential tokens from user profile cache to prevent accidental UI/navigation leakage
  delete baseUser.token;
  delete baseUser.accessToken;
  delete baseUser.access_token;
  delete baseUser.refreshToken;
  delete baseUser.refresh_token;
  delete baseUser.jwt;
  delete baseUser.password;

  const userType = getResolvedUserType(baseUser) || CUSTOMER_USER_TYPE;
  const customerFlag =
    userType.toLowerCase() === 'customer' || isCustomerUser(baseUser);

  const sanitizedUser = {
    ...baseUser,
    email: baseUser.email || baseUser.Email || fallbackEmail || '',
    userType,
    ...(customerFlag ? { sessionPolicy: MANUAL_LOGOUT_POLICY } : {}),
  };

  await setAsyncData('user', sanitizedUser);
  try {
    await AsyncStorage.setItem('user', JSON.stringify(sanitizedUser));
  } catch {
    // non-fatal mirror error
  }

  if (accessToken) {
    await SecureStorageService.saveAuthToken(accessToken);
  }
  if (refreshToken) {
    await SecureStorageService.saveRefreshToken(refreshToken);
  }

  return sanitizedUser;
}

export async function getStoredSessionUser(): Promise<any | null> {
  try {
    const stored = await getAsyncData('user');
    if (
      stored &&
      typeof stored === 'object' &&
      Object.keys(stored).length > 0
    ) {
      return stored;
    }
    const raw = await AsyncStorage.getItem('user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        Object.keys(parsed).length > 0
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore parse failure
  }
  return null;
}

export async function getStoredAuthToken(): Promise<string | null> {
  try {
    const secureTok = await SecureStorageService.getAuthToken();
    if (typeof secureTok === 'string' && secureTok.trim().length > 0) {
      return secureTok.trim();
    }
    const asyncTok = await getAsyncData('authToken');
    if (typeof asyncTok === 'string' && asyncTok.trim().length > 0) {
      return asyncTok.trim();
    }
    const user = await getStoredSessionUser();
    const tok =
      user?.token ??
      user?.accessToken ??
      user?.jwt ??
      user?.user?.token ??
      user?.user?.accessToken ??
      null;
    if (typeof tok === 'string' && tok.trim().length > 0) {
      return tok.trim();
    }
  } catch {
    // ignore storage read failure
  }
  return null;
}

export async function isStoredCustomerSession(): Promise<boolean> {
  const user = await getStoredSessionUser();
  if (!user) return false;
  return isCustomerUser(user);
}

/**
 * Clears local auth tokens and user session.
 * Enforce rule: for userType === 'Customer', ONLY explicit `reason === 'manual'`
 * clears tokens/session; automatic expiry or background calls preserve the session.
 */
export async function clearCustomerSession(
  options: { reason?: LogoutReason } = {},
): Promise<boolean> {
  const reason: LogoutReason = options.reason ?? 'auto';
  const stored = await getStoredSessionUser();

  if (stored && isCustomerUser(stored) && reason !== 'manual') {
    return false;
  }

  try {
    await Promise.all([
      AsyncStorage.removeItem('user'),
      removeAsyncDataKey('user'),
      removeAsyncDataKey('role_permissions'),
      removeAsyncDataKey('cart'),
      removeAsyncDataKey('cart_items'),
      removeAsyncDataKey('wishlist'),
      removeAsyncDataKey('saved_addresses'),
      removeAsyncDataKey('applied_coupon'),
      removeAsyncDataKey('cached_payments'),
      removeAsyncDataKey('saved_payment_methods'),
      removeAsyncDataKey('default_payment'),
      removeAsyncDataKey('recent_searches'),
      SecureStorageService.clearSession(),
    ]);
    try {
      const { clearCachedPermissions } = require('../utils/permissionHelper');
      await clearCachedPermissions?.();
    } catch {
      // ignore if permissionHelper unavailable
    }
    try {
      const ms = require('./main-service');
      ms.clearRuntimeCaches?.();
      ms.emitCartUpdate?.([]);
      ms.emitWishlistUpdate?.([]);
    } catch {
      // ignore if main-service unavailable
    }
  } catch {
    // ignore cleanup failure
  }
  return true;
}
