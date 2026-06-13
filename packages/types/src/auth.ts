/** Supported user roles in the platform */
export const UserRole = {
  USER: 'USER',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

/** Audit log action types for tracking all sensitive operations */
export const AuditAction = {
  REGISTER: 'REGISTER',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAIL: 'LOGIN_FAIL',
  LOGOUT: 'LOGOUT',
  TOKEN_REFRESH: 'TOKEN_REFRESH',
  EMAIL_VERIFIED: 'EMAIL_VERIFIED',
  PASSWORD_RESET_REQUEST: 'PASSWORD_RESET_REQUEST',
  PASSWORD_RESET_COMPLETE: 'PASSWORD_RESET_COMPLETE',
  TWO_FA_ENABLED: 'TWO_FA_ENABLED',
  TWO_FA_DISABLED: 'TWO_FA_DISABLED',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

/** Registration request payload */
export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  referralCode?: string;
  hCaptchaToken?: string;
  /** Honeypot field — should always be empty for real users */
  website?: string;
}

/** Login request payload */
export interface LoginRequest {
  email: string;
  password: string;
  hCaptchaToken?: string;
  /** Honeypot field — should always be empty for real users */
  website?: string;
}

/** JWT access token payload */
export interface TokenPayload {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

/** Successful auth response with access token */
export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    isVerified: boolean;
    isTwoFAEnabled: boolean;
  };
}

/** Generic API success response wrapper */
export interface ApiResponse<T = unknown> {
  success: true;
  data: T;
  message?: string;
}

/** Generic API error response */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/** Token refresh response */
export interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
}

/** Generic message response (for register, logout, etc.) */
export interface MessageResponse {
  message: string;
}
