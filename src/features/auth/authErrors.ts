import { getApiErrorMessage } from "@/lib/api/auth";
import { extractErrorPayload } from "@/lib/api/errorMessages";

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
  EMAIL_ALREADY_REGISTERED: 'Email này đã được đăng ký. Hãy đăng nhập, bấm nút Google hoặc dùng "Quên mật khẩu".',
  GOOGLE_LOGIN_DISABLED: "Tài khoản này đã tắt đăng nhập Google. Hãy đăng nhập bằng mật khẩu rồi liên kết lại trong Hồ sơ.",
  GOOGLE_ACCOUNT_MISMATCH: "Tài khoản này đã liên kết với một tài khoản Google khác.",
  GOOGLE_EMAIL_MISMATCH: "Gmail bạn chọn không trùng email của tài khoản.",
  GOOGLE_ALREADY_LINKED: "Tài khoản Google này đã liên kết với tài khoản khác.",
  GOOGLE_EMAIL_NOT_VERIFIED: "Google chưa xác minh email này.",
  GOOGLE_INVALID_TOKEN: "Không xác minh được tài khoản Google. Vui lòng thử lại.",
  GOOGLE_UNAVAILABLE: "Google đang không phản hồi. Vui lòng thử lại sau.",
  GOOGLE_CUSTOMERS_ONLY: "Tài khoản nhân viên không dùng đăng nhập Google.",
  PASSWORD_REQUIRED: "Hãy đặt mật khẩu trước khi huỷ liên kết Google.",
  ACCOUNT_ALREADY_VERIFIED: "Email này đã được xác thực. Bạn có thể đăng nhập.",
  INVALID_OTP: "Mã OTP không đúng hoặc đã hết hạn.",
  MAX_OTP_ATTEMPTS_REACHED: "Bạn đã nhập sai mã OTP quá số lần cho phép. Vui lòng yêu cầu gửi mã mới.",
  RESEND_COOLDOWN_ACTIVE: "Vui lòng chờ một lát trước khi yêu cầu gửi lại mã OTP.",
  MAX_RESEND_ATTEMPTS_REACHED: "Bạn đã vượt quá số lần gửi lại mã OTP cho phép. Vui lòng thử lại sau.",
  PASSWORD_RESET_LOCKED: "Bạn đã yêu cầu đặt lại mật khẩu quá số lần cho phép. Vui lòng thử lại sau 24 giờ.",
  PASSWORD_RESET_UNAVAILABLE: "Hệ thống gửi mã tạm thời không khả dụng. Vui lòng thử lại sau.",
  USER_NOT_FOUND: "Không tìm thấy tài khoản với email này.",
};

/** Gợi ý chung cho mọi lần sai mật khẩu, nên không tiết lộ email nào dùng Google. */
export const WRONG_PASSWORD_MESSAGE =
  'Email hoặc mật khẩu không đúng. Nếu bạn đăng ký bằng Google, hãy bấm nút Google hoặc dùng "Quên mật khẩu".';

/** Backend dùng chung mã `INVALID_CREDENTIALS` cho nhiều tình huống, chỉ phân biệt được qua câu tiếng Anh. */
const CREDENTIAL_CASES: ReadonlyArray<[pattern: RegExp, message: string]> = [
  [/not supported for staff/i, "Tài khoản nhân viên không đăng nhập bằng Google. Vui lòng dùng email và mật khẩu."],
  [/suspended or deleted/i, "Tài khoản đã bị khoá."],
  [/google/i, "Không xác minh được tài khoản Google. Vui lòng thử lại."],
];

export function toAuthError(error: unknown, fallback?: string): AuthError {
  const { code, message: serverMessage, status } = extractErrorPayload(error);
  const message =
    code === "INVALID_CREDENTIALS" || (!code && status === 401)
      ? CREDENTIAL_CASES.find(([pattern]) => pattern.test(serverMessage ?? ""))?.[1] ?? WRONG_PASSWORD_MESSAGE
      : (code ? MESSAGES_BY_CODE[code] : undefined) ?? getApiErrorMessage(error, fallback);
  return new AuthError(message, code, error);
}
