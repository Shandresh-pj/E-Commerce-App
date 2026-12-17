import axios from 'axios';
import Defaults from '../../config';
import {
  clearCustomerSession,
  CUSTOMER_USER_TYPE,
  extractAuthPayload,
  getStoredAuthToken,
  LogoutReason,
} from './customerSession';

const HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  ...(Defaults.apis.api_key ? { API_KEY: String(Defaults.apis.api_key) } : {}),
};
const REQ_CONFIG = { headers: HEADERS, timeout: 12000 };

async function getAuthorizedConfig() {
  const token = await getStoredAuthToken();
  if (!token) return REQ_CONFIG;
  return {
    ...REQ_CONFIG,
    headers: {
      ...HEADERS,
      Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
    },
  };
}

export interface EmailCheckResult {
  foundEndpoint: boolean;
  registered: boolean;
  exists: boolean;
  userType: string;
  message: string;
  user: any | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: string | number | null;
  status: number;
  rawData: any;
}

const isRouteNotFoundError = (err: any): boolean => {
  const status = err?.response?.status;
  if (status === 404 || status === 405) return true;
  if (!err?.response) return true;
  return false;
};

async function postWithRouteFallback(
  paths: string[],
  payload: any,
  configOverride?: { headers?: Record<string, string>; timeout?: number },
) {
  let lastError: any = null;
  const config = configOverride || REQ_CONFIG;
  for (let i = 0; i < paths.length; i++) {
    try {
      return await axios.post(
        Defaults.apis.baseUrl + paths[i],
        payload,
        config,
      );
    } catch (err: any) {
      lastError = err;
      if (!isRouteNotFoundError(err) || i === paths.length - 1) {
        throw err;
      }
    }
  }
  throw lastError;
}

class AuthService {
  signup(data: any) {
    return axios.post(
      Defaults.apis.baseUrl + Defaults.apis.user.signup,
      { ...data, userType: data?.userType || CUSTOMER_USER_TYPE },
      REQ_CONFIG,
    );
  }

  register(data: {
    name: string;
    email: string;
    password: string;
    mobilenumber: string;
    userType?: string;
    role_id?: number;
  }) {
    const payload = {
      ...data,
      email: data.email.trim(),
      userType: data.userType || CUSTOMER_USER_TYPE,
      role_id: data.role_id ?? 8,
    };
    return postWithRouteFallback(
      ['/api/auth/register', '/auth/register'],
      payload,
    );
  }

  loginNew(data: { email: string; password: string; userType?: string } | any) {
    const payload = {
      ...data,
      email: typeof data?.email === 'string' ? data.email.trim() : data?.email,
      userType: data?.userType || CUSTOMER_USER_TYPE,
    };
    return postWithRouteFallback(
      ['/api/auth/login', '/auth/login', Defaults.apis.user.login],
      payload,
    );
  }

  async checkCustomerEmail(
    email: string,
    userType: string = CUSTOMER_USER_TYPE,
  ): Promise<EmailCheckResult> {
    const cleanEmail = email.trim();
    const candidatePaths = ['/api/auth/check-email'];
    let lastStatus = 0;
    let lastRaw: any = null;

    for (let i = 0; i < candidatePaths.length; i++) {
      try {
        const res = await axios.post(
          Defaults.apis.baseUrl + candidatePaths[i],
          { email: cleanEmail, userType },
          REQ_CONFIG,
        );
        const extracted = extractAuthPayload(res, cleanEmail, userType);
        return {
          foundEndpoint: true,
          registered: extracted.registered,
          exists: extracted.registered,
          userType: extracted.userType,
          message:
            extracted.message ||
            (extracted.registered
              ? 'Customer account found for this email.'
              : 'New email address — ready to register.'),
          user: extracted.user,
          accessToken: extracted.accessToken,
          refreshToken: extracted.refreshToken,
          expiresIn: extracted.expiresIn,
          status: extracted.status,
          rawData: extracted.rawData,
        };
      } catch (err: any) {
        const status = err?.response?.status ?? 0;
        const data = err?.response?.data;
        lastStatus = status;
        lastRaw = data ?? null;

        // If endpoint returned structured JSON indicating 404 not registered or 409 already registered
        const hasStructuredFlag =
          data &&
          typeof data === 'object' &&
          (typeof data.registered === 'boolean' ||
            typeof data.isRegistered === 'boolean' ||
            typeof data.exists === 'boolean' ||
            typeof data.found === 'boolean' ||
            status === 409);

        if (hasStructuredFlag) {
          const extracted = extractAuthPayload(
            err.response,
            cleanEmail,
            userType,
          );
          const reg = status === 409 ? true : extracted.registered;
          return {
            foundEndpoint: true,
            registered: reg,
            exists: reg,
            userType: extracted.userType,
            message:
              extracted.message ||
              (reg
                ? 'Customer email is already registered.'
                : 'Email is not registered yet.'),
            user: extracted.user,
            accessToken: extracted.accessToken,
            refreshToken: extracted.refreshToken,
            expiresIn: extracted.expiresIn,
            status: status || 200,
            rawData: extracted.rawData,
          };
        }

        if (!isRouteNotFoundError(err)) {
          throw err;
        }
      }
    }

    return {
      foundEndpoint: false,
      registered: false,
      exists: false,
      userType,
      message: 'Email validated locally — proceed to register or sign in.',
      user: null,
      accessToken: null,
      refreshToken: null,
      expiresIn: null,
      status: lastStatus,
      rawData: lastRaw,
    };
  }

  refreshCustomerToken(
    refreshToken: string,
    userType: string = CUSTOMER_USER_TYPE,
  ) {
    return postWithRouteFallback(
      [
        '/api/auth/refresh',
        '/api/auth/refresh-token',
        '/auth/refresh-token',
      ],
      { refreshToken, userType },
    );
  }

  forgotPassword(data: any) {
    const payload = {
      ...data,
      email: typeof data?.email === 'string' ? data.email.trim() : data?.email,
      userType: data?.userType || CUSTOMER_USER_TYPE,
    };
    return postWithRouteFallback(
      [
        '/api/password/forgot-password',
        '/api/auth/forgot-password',
        '/auth/forgot-password',
        Defaults.apis.user.apiPath + '/Auth/Reset/Password',
      ],
      payload,
    );
  }

  resetPassword(data: {
    token: string;
    password?: string;
    newPassword?: string;
    confirmPassword?: string;
  }) {
    const finalPassword = data.password ?? data.newPassword ?? '';
    return postWithRouteFallback(['/api/password/reset-password'], {
      token: String(data.token || '').trim(),
      password: finalPassword,
      newPassword: finalPassword,
      ...(data.confirmPassword !== undefined
        ? { confirmPassword: data.confirmPassword }
        : {}),
    });
  }

  async setPassword(data: {
    email: string;
    newPassword: string;
    confirmPassword?: string;
    otp?: string;
    token?: string;
    userType?: string;
  }) {
    const config = await getAuthorizedConfig();
    const payload = {
      email: data.email.trim(),
      newPassword: data.newPassword,
      password: data.newPassword,
      confirmPassword: data.confirmPassword ?? data.newPassword,
      ...(data.otp ? { otp: data.otp.trim() } : {}),
      ...(data.token ? { token: data.token.trim() } : {}),
      userType: data.userType || CUSTOMER_USER_TYPE,
    };
    return postWithRouteFallback(
      [
        '/api/auth/set-password',
        '/api/password/reset-password',
        '/api/password/change-password',
        '/auth/set-password',
        '/api/Auth/SetPassword',
        '/api/Auth/Reset/Password',
      ],
      payload,
      config,
    );
  }

  async changePassword(data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword?: string;
    email?: string;
    userType?: string;
  }) {
    const config = await getAuthorizedConfig();
    const payload = {
      currentPassword: data.currentPassword,
      oldPassword: data.currentPassword,
      newPassword: data.newPassword,
      password: data.newPassword,
      confirmPassword: data.confirmPassword ?? data.newPassword,
      ...(data.email ? { email: data.email.trim() } : {}),
      userType: data.userType || CUSTOMER_USER_TYPE,
    };
    return postWithRouteFallback(
      [
        '/api/auth/change-password',
        '/api/password/change-my-password',
        '/api/password/change-password',
        '/auth/change-password',
        '/api/Auth/ChangePassword',
        '/api/Auth/Change/Password',
      ],
      payload,
      config,
    );
  }

  async changeMyPassword(data: {
    oldPassword?: string;
    currentPassword?: string;
    newPassword: string;
    confirmPassword?: string;
  }) {
    const config = await getAuthorizedConfig();
    const current = data.oldPassword ?? data.currentPassword ?? '';
    return postWithRouteFallback(
      ['/api/password/change-my-password', '/api/auth/change-password'],
      {
        oldPassword: current,
        currentPassword: current,
        current_password: current,
        newPassword: data.newPassword,
        new_password: data.newPassword,
        confirmPassword: data.confirmPassword ?? data.newPassword,
      },
      config,
    );
  }

  async adminChangePassword(data: {
    userId: number;
    newPassword: string;
    oldPassword?: string;
  }) {
    const config = await getAuthorizedConfig();
    return postWithRouteFallback(
      ['/api/password/change-password'],
      {
        userId: data.userId,
        user_id: data.userId,
        newPassword: data.newPassword,
        new_password: data.newPassword,
        ...(data.oldPassword ? { oldPassword: data.oldPassword } : {}),
      },
      config,
    );
  }

  sendOtp(email: string, userType: string = CUSTOMER_USER_TYPE) {
    return postWithRouteFallback(
      ['/api/auth/send-otp', '/api/otp/send', '/auth/send-otp'],
      {
        email: email.trim(),
        userType,
      },
    );
  }

  verifyOtp(email: string, otp: string, userType: string = CUSTOMER_USER_TYPE) {
    return postWithRouteFallback(
      ['/api/auth/verify-otp', '/api/otp/verify', '/auth/verify-otp'],
      {
        email: email.trim(),
        otp,
        userType,
      },
    );
  }

  googleLogin(data: {
    email: string;
    name?: string;
    idToken?: string;
    userType?: string;
  }) {
    return postWithRouteFallback(['/api/auth/google', '/auth/google'], {
      ...data,
      userType: data.userType || CUSTOMER_USER_TYPE,
    });
  }

  logout(reason: LogoutReason = 'auto') {
    return clearCustomerSession({ reason });
  }

  manualLogout() {
    return clearCustomerSession({ reason: 'manual' });
  }
}

export default new AuthService();
