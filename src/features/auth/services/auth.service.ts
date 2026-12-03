import type { AuthUser, RegisterInput, UserRole } from "../types";
import {
  apiForgotPassword,
  apiGoogleLogin,
  apiLogin,
  apiLogout,
  apiRegister,
  apiResetPassword,
  apiResendVerification,
  apiVerifyEmail,
  decodeJwtPayload,
  getApiErrorMessage,
} from "@/lib/api/auth";
import { ApiError, type LoginResponse } from "@/api_client";
import { setRememberSession } from "@/lib/auth/session";




export interface RegisterResult {
  /** true nếu tài khoản cần xác thực email bằng OTP trước khi đăng nhập. */
  requiresVerification: boolean;
}


/** Lỗi đăng nhập / đăng ký: giữ mã lỗi của backend để UI rẽ nhánh được (vd. chưa xác thực email). */
export class AuthError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = "AuthError";
  }
}

/** Backend trả câu tiếng Anh; các câu người dùng hay gặp được đổi sang tiếng Việt. */
const TRANSLATIONS: ReadonlyArray<[pattern: RegExp, message: string]> = [
  [/invalid email or password/i, "Email hoặc mật khẩu không đúng."],
  [/account is locked/i, "Tài khoản tạm khoá 15 phút do đăng nhập sai quá nhiều lần."],
  [/not verified/i, "Tài khoản chưa xác thực email."],
  [/not supported for staff/i, "Tài khoản nhân viên không đăng nhập bằng Google. Vui lòng dùng email và mật khẩu."],
  [/suspended or deleted/i, "Tài khoản đã bị khoá hoặc chưa xác thực email."],
  [/google token|google id token/i, "Không xác minh được tài khoản Google. Vui lòng thử lại."],
  [/already registered/i, "Email này đã được đăng ký."],
  [/already verified/i, "Email này đã được xác thực. Bạn có thể đăng nhập."],
  [/invalid or expired otp/i, "Mã OTP không đúng hoặc đã hết hạn."],
];

function toAuthError(error: unknown, fallback?: string): AuthError {
  const code = error instanceof ApiError ? (error.body as { code?: string } | undefined)?.code : undefined;
  const message = getApiErrorMessage(error, fallback);
  return new AuthError(TRANSLATIONS.find(([pattern]) => pattern.test(message))?.[1] ?? message, code);
}

/** Chạy lời gọi API và đổi lỗi thành Error có message tiếng Việt để UI hiển thị trực tiếp. */
async function withFriendlyError<T>(call: () => Promise<T>, fallback?: string): Promise<T> {
  try {
    return await call();
  } catch (error) {
    throw toAuthError(error, fallback);
  }
}

const VALID_ROLES: readonly UserRole[] = ["ADMIN", "MANAGER", "STAFF", "DESIGNER", "CUSTOMER"] as const;

export function normalizeUserRole(rawRoles: unknown, fallback: UserRole = "CUSTOMER"): UserRole {
  const candidates = Array.isArray(rawRoles) ? rawRoles : [rawRoles];
  for (const item of candidates) {
    let rawRoleStr = "";
    if (typeof item === "string") {
      rawRoleStr = item;
    } else if (item && typeof item === "object" && "authority" in item) {
      rawRoleStr = String((item as { authority: unknown }).authority);
    }
    const normalized = rawRoleStr.replace(/^ROLE_/i, "").trim().toUpperCase();
    if (VALID_ROLES.includes(normalized as UserRole)) {
      return normalized as UserRole;
    }
  }
  return fallback;
}

function extractRoleFromPayload(payload: Record<string, unknown> | null): UserRole {
  if (!payload) return "CUSTOMER";
  // Backend JWT claims: "roles": ["ROLE_MANAGER"] hoặc "role": "MANAGER"
  return normalizeUserRole(payload.roles ?? payload.role ?? payload.authorities, "CUSTOMER");
}

function userFromTokens(tokens: LoginResponse, fallbackEmail: string): AuthUser {
  const payload = tokens.accessToken ? decodeJwtPayload(tokens.accessToken) : null;
  const subject = typeof payload?.sub === "string" ? payload.sub : undefined;
  const email = typeof payload?.email === "string" ? payload.email : fallbackEmail;
  return {
    userId: subject || email,
    email,
    fullName: typeof payload?.name === "string" ? payload.name : email.split("@")[0],
    role: extractRoleFromPayload(payload),
  };
}

/** Gọi backend thật qua api_client (swagger.json). */
const realAuthService = {
  async login(email: string, password: string, remember = true): Promise<AuthUser> {
    const normalizedEmail = email.trim().toLowerCase();
    const tokens = await withFriendlyError(() => apiLogin(normalizedEmail, password), "Đăng nhập không thành công.");
    setRememberSession(remember);
    return userFromTokens(tokens, normalizedEmail);
  },
  /** `idToken` do nút Google Identity Services trả về. Backend tự tạo tài khoản khách nếu email chưa có. */
  async loginWithGoogle(idToken: string, remember = true): Promise<AuthUser> {
    const tokens = await withFriendlyError(() => apiGoogleLogin(idToken), "Đăng nhập Google không thành công.");
    setRememberSession(remember);
    return userFromTokens(tokens, "");
  },
  async logout(): Promise<void> {
    await apiLogout();
  },
  async getCurrentUser(): Promise<AuthUser | null> { return null; },
  async register(data: RegisterInput): Promise<RegisterResult> {
    await withFriendlyError(
      () => apiRegister(data.email.trim().toLowerCase(), data.password, data.confirmPassword),
      "Đăng ký không thành công.",
    );
    // Backend tạo tài khoản ở trạng thái PENDING_VERIFICATION và gửi OTP qua email.
    return { requiresVerification: true };
  },
  async verifyEmail(email: string, otp: string): Promise<void> {
    await withFriendlyError(() => apiVerifyEmail(email.trim().toLowerCase(), otp.trim()), "Xác thực email không thành công.");
  },
  async resendVerification(email: string): Promise<void> {
    await withFriendlyError(() => apiResendVerification(email.trim().toLowerCase()), "Không gửi lại được mã OTP.");
  },
  async requestPasswordReset(email: string): Promise<void> {
    await withFriendlyError(
      () => apiForgotPassword(email.trim().toLowerCase()),
      "Không thể gửi yêu cầu đặt lại mật khẩu."
    );
  },
  async resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
    await withFriendlyError(
      () => apiResetPassword(email.trim().toLowerCase(), otp.trim(), newPassword),
      "Không thể đổi mật khẩu.",
    );
  },
};

export const authService = realAuthService;
