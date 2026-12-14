/**
 * Error standar yang dilempar oleh lapisan API (mock maupun HTTP).
 * Backend Java disarankan mengembalikan body error:
 *   { "code": "INVALID_CREDENTIALS", "message": "...", "fields": { "username": "..." } }
 */
export class ApiError extends Error {
  constructor(code, message, { status = 400, fields = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

export const ERR = {
  VALIDATION: 'VALIDATION',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_INACTIVE: 'ACCOUNT_INACTIVE',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE: 'DUPLICATE',
  HAS_ACTIVE_ORDERS: 'HAS_ACTIVE_ORDERS',
  ALREADY_PAID: 'ALREADY_PAID',
  INVALID_TRANSITION: 'INVALID_TRANSITION',
  INSUFFICIENT_PAYMENT: 'INSUFFICIENT_PAYMENT',
  SERVER: 'SERVER',
};

export const SERVER_MESSAGE = 'Terjadi kendala. Silakan coba beberapa saat lagi.';

export function isServerError(e) {
  return !e || !(e instanceof ApiError) || e.code === ERR.SERVER;
}
