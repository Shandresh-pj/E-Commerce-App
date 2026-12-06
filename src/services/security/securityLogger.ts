type SecurityEventType =
  | 'AUTH_SUCCESS'
  | 'AUTH_FAILURE'
  | 'BIOMETRIC_GATE'
  | 'PAYMENT_INITIATED'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILURE'
  | 'PRICE_VALIDATION_ERROR'
  | 'SESSION_EXPIRED';

const REDACTED_KEYS = new Set([
  'password',
  'newPassword',
  'currentPassword',
  'confirmPassword',
  'token',
  'accessToken',
  'access_token',
  'refreshToken',
  'refresh_token',
  'jwt',
  'cvv',
  'cardNumber',
  'rawDigits',
  'authorization',
  'Authorization',
  'otp',
  'pin',
  'secret',
  'apiKey',
  'api_key',
]);

const sanitizeObject = (obj: unknown, depth = 0): unknown => {
  if (depth > 4 || obj === null || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item, depth + 1));
  }
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(key)) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = sanitizeObject(val, depth + 1);
    }
  }
  return result;
};

export const SecurityLogger = {
  logEvent(event: SecurityEventType, details?: Record<string, any>): void {
    if (!__DEV__) return;
    const sanitized = details ? sanitizeObject(details) : {};
    console.log(
      `[SVK SECURITY AUDIT] [${new Date().toISOString()}] ${event}`,
      sanitized,
    );
  },
};
