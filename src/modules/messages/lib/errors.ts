/** Everything that can go wrong and is explained to the member. Text: `messages.error.<code>`. */
export const ERROR_CODES = [
  'address-empty', 'address-bad', 'address-insecure', 'unreachable', 'not-a-server', 'offline', 'too-many-tries',
  'closed', 'unsupported', 'bad-token', 'name-taken', 'name-bad', 'password-weak', 'wrong-login', 'session-ended',
  'no-such-person', 'other-server', 'yourself', 'id-bad', 'code-no-address', 'code-bad', 'not-allowed',
  'not-encrypted', 'identity-changed', 'too-big', 'file-empty', 'file-damaged', 'file-gone',
  'recovery-bad', 'recovery-wrong', 'recovery-none', 'camera-denied', 'storage', 'keys', 'other',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export class MessagingError extends Error {
  constructor(readonly code: ErrorCode, message: string = code) {
    super(message);
    this.name = 'MessagingError';
  }
}

interface ServerError {
  errcode?: string;
  httpStatus?: number;
  name?: string;
}

/** Turns anything thrown by the browser, the SDK or a server into one of the codes above. */
export function errorCode(error: unknown): ErrorCode {
  if (error instanceof MessagingError) return error.code;
  const e = (error ?? {}) as ServerError;
  switch (e.errcode) {
    case 'M_LIMIT_EXCEEDED': return 'too-many-tries';
    case 'M_USER_IN_USE':
    case 'M_EXCLUSIVE': return 'name-taken';
    case 'M_INVALID_USERNAME': return 'name-bad';
    case 'M_WEAK_PASSWORD':
    case 'M_PASSWORD_TOO_SHORT': return 'password-weak';
    case 'M_UNKNOWN_TOKEN': return 'session-ended';
    case 'M_TOO_LARGE': return 'too-big';
    case 'M_FORBIDDEN': return 'not-allowed';
  }
  if (e.name === 'ConnectionError') return navigator.onLine === false ? 'offline' : 'unreachable';
  if (e.name === 'QuotaExceededError') return 'storage';
  return 'other';
}

/** The request never got an answer, so trying again later makes sense. */
export function isConnectionProblem(error: unknown): boolean {
  const e = (error ?? {}) as ServerError;
  if (error instanceof MessagingError) return error.code === 'unreachable' || error.code === 'offline';
  return e.name === 'ConnectionError' || e.name === 'AbortError' || e.name === 'TimeoutError' ||
    (typeof e.httpStatus === 'number' && e.httpStatus >= 500);
}
