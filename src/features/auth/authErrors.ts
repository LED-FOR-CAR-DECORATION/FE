import { ApiError } from "@/api_client";
import { getApiErrorMessage } from "@/lib/api/auth";

/** Lỗi đăng nhập / đăng ký: giữ mã lỗi của backend để UI rẽ nhánh được, và giữ lỗi gốc ở `cause`. */
export class AuthError extends Error {
  constructor(message: string, readonly code: string | undefined, cause: unknown) {
    super(message, { cause });
    this.name = "AuthError";
  }
}

/** Câu tiếng Việt theo `code` ổn định của backend. */
const MESSAGES_BY_CODE: Record<string, string> = {
  ACCOUNT_LOCKED: "Tài khoản tạm khoá 15 phút do đăng nhập sai quá nhiều lần.",
  ACCOUNT_NOT_VERIFIED: "Tài khoản chưa xác thực email.",
  EMAIL_ALREADY_REGISTERED: "Email này đã được đăng ký.",
  ACCOUNT_ALREADY_VERIFIED: "Email này đã được xác thực. Bạn có thể đăng nhập.",
  INVALID_OTP: "Mã OTP không đúng hoặc đã hết hạn.",
};

/** Backend dùng chung mã `INVALID_CREDENTIALS` cho nhiều tình huống, chỉ phân biệt được qua câu tiếng Anh. */
const CREDENTIAL_CASES: ReadonlyArray<[pattern: RegExp, message: string]> = [
  [/not supported for staff/i, "Tài khoản nhân viên không đăng nhập bằng Google. Vui lòng dùng email và mật khẩu."],
  [/suspended or deleted/i, "Tài khoản đã bị khoá hoặc chưa xác thực email."],
  [/google/i, "Không xác minh được tài khoản Google. Vui lòng thử lại."],
];

export function toAuthError(error: unknown, fallback?: string): AuthError {
  const body = error instanceof ApiError ? (error.body as { code?: string; message?: string } | undefined) : undefined;
  const code = body?.code;
  const message =
    code === "INVALID_CREDENTIALS"
      ? CREDENTIAL_CASES.find(([pattern]) => pattern.test(body?.message ?? ""))?.[1] ?? "Email hoặc mật khẩu không đúng."
      : (code ? MESSAGES_BY_CODE[code] : undefined) ?? getApiErrorMessage(error, fallback);
  return new AuthError(message, code, error);
}
