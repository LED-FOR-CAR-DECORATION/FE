import { ApiError } from "@/api_client";
import type { ErrorResponse } from "@/api_client";

/** Kiểm tra chuỗi có dấu tiếng Việt để tránh để lọt thông báo lỗi tiếng Anh từ backend/trình duyệt. */
export function hasVietnameseText(text: string): boolean {
  return /[À-ỹĐđ]/.test(text);
}

/** Thông báo tiếng Việt theo mã HTTP chung. */
export const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.",
  401: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy dữ liệu yêu cầu.",
  408: "Hết thời gian chờ kết nối. Vui lòng thử lại.",
  409: "Yêu cầu bị xung đột với trạng thái dữ liệu hiện tại.",
  413: "Tệp tải lên vượt quá dung lượng cho phép.",
  422: "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.",
  423: "Tài khoản tạm khoá 15 phút do đăng nhập sai quá nhiều lần.",
  429: "Bạn thao tác quá nhanh hoặc đã vượt giới hạn cho phép. Vui lòng thử lại sau.",
  500: "Máy chủ gặp sự cố. Vui lòng thử lại sau.",
  502: "Máy chủ tạm thời không phản hồi. Vui lòng thử lại sau.",
  503: "Hệ thống tạm thời gián đoạn. Vui lòng thử lại sau.",
  504: "Máy chủ phản hồi quá lâu. Vui lòng thử lại sau.",
};

/** Thông báo tiếng Việt cho các mã lỗi ổn định từ backend (GlobalExceptionHandler). */
export const BACKEND_ERROR_CODES: Record<string, string> = {
  // IAM / Auth
  ACCOUNT_LOCKED: "Tài khoản tạm khoá 15 phút do đăng nhập sai quá nhiều lần.",
  ACCOUNT_NOT_VERIFIED: "Tài khoản chưa xác thực email. Vui lòng kiểm tra mã OTP trong hộp thư.",
  EMAIL_ALREADY_REGISTERED:
    'Email này đã được đăng ký. Hãy đăng nhập, bấm nút Google hoặc dùng "Quên mật khẩu".',
  ACCOUNT_ALREADY_VERIFIED: "Email này đã được xác thực. Bạn có thể đăng nhập.",
  INVALID_OTP: "Mã OTP không đúng hoặc đã hết hạn.",
  MAX_OTP_ATTEMPTS_REACHED: "Bạn đã nhập sai mã OTP quá số lần cho phép. Vui lòng yêu cầu gửi mã mới.",
  RESEND_COOLDOWN_ACTIVE: "Vui lòng chờ một lát trước khi yêu cầu gửi lại mã OTP.",
  MAX_RESEND_ATTEMPTS_REACHED: "Bạn đã vượt quá số lần gửi lại mã OTP cho phép. Vui lòng thử lại sau.",
  PASSWORD_RESET_LOCKED:
    "Bạn đã yêu cầu đặt lại mật khẩu quá số lần cho phép. Vui lòng thử lại sau 24 giờ.",
  PASSWORD_RESET_UNAVAILABLE: "Hệ thống gửi mã tạm thời không khả dụng. Vui lòng thử lại sau.",
  USER_NOT_FOUND: "Không tìm thấy tài khoản tương ứng.",
  GOOGLE_LOGIN_DISABLED:
    "Tài khoản này đã tắt đăng nhập Google. Hãy đăng nhập bằng mật khẩu rồi liên kết lại trong Hồ sơ.",
  GOOGLE_ACCOUNT_MISMATCH: "Tài khoản này đã liên kết với một tài khoản Google khác.",
  GOOGLE_EMAIL_MISMATCH: "Gmail bạn chọn không trùng email của tài khoản.",
  GOOGLE_ALREADY_LINKED: "Tài khoản Google này đã liên kết với tài khoản khác.",
  GOOGLE_EMAIL_NOT_VERIFIED: "Google chưa xác minh email này.",
  GOOGLE_INVALID_TOKEN: "Không xác minh được tài khoản Google. Vui lòng thử lại.",
  GOOGLE_UNAVAILABLE: "Google đang không phản hồi. Vui lòng thử lại sau.",
  GOOGLE_CUSTOMERS_ONLY: "Tài khoản nhân viên không dùng đăng nhập Google.",
  PASSWORD_REQUIRED: "Hãy đặt mật khẩu trước khi huỷ liên kết Google.",

  // Commerce / Cart / Orders / Payments
  DIGITAL_ITEM_QUANTITY_LIMIT: "Sản phẩm kỹ thuật số này đã có trong giỏ hàng (tối đa 1 sản phẩm).",
  PRODUCT_ALREADY_OWNED: "Bạn đã sở hữu sản phẩm kỹ thuật số này trong tài khoản.",
  INSUFFICIENT_STOCK: "Số lượng yêu cầu vượt quá số lượng tồn kho khả dụng.",
  PRODUCT_NOT_AVAILABLE: "Sản phẩm hiện không khả dụng để đặt mua.",
  INVALID_CART_ITEM: "Sản phẩm trong giỏ hàng không hợp lệ.",
  CART_ITEM_NOT_FOUND: "Sản phẩm không tồn tại trong giỏ hàng.",
  DELIVERY_ADDRESS_REQUIRED: "Vui lòng chọn địa chỉ giao hàng cho sản phẩm vật lý.",
  ADDRESS_NOT_FOUND: "Không tìm thấy địa chỉ giao hàng.",
  ORDER_NOT_FOUND: "Không tìm thấy đơn hàng.",
  ORDER_NOT_DELIVERED_YET: "Đơn hàng chưa được giao hoàn tất nên chưa thể thực hiện thao tác này.",
  INVALID_ORDER_STATUS_TRANSITION: "Trạng thái đơn hàng đã thay đổi nên thao tác không còn hợp lệ.",
  PAYMENT_SESSION_NOT_FOUND: "Không tìm thấy phiên thanh toán cho đơn hàng này.",
  PAYMENT_SESSION_NOT_CANCELLABLE:
    "Phiên thanh toán không thể hủy (có thể đã thanh toán hoặc đã hết hạn).",
  PRODUCT_NOT_PURCHASED: "Bạn cần có đơn hàng đã hoàn tất với sản phẩm này để đánh giá.",
  PRODUCT_REVIEW_NOT_FOUND: "Đánh giá này không còn tồn tại.",
  PRODUCT_NOT_FOUND: "Không tìm thấy sản phẩm.",
  BUNDLE_NOT_FOUND: "Không tìm thấy gói sản phẩm.",
  SUBSCRIPTION_NOT_FOUND: "Không tìm thấy gói hội viên.",
  CHARACTER_NOT_FOUND: "Không tìm thấy nhân vật.",
  VERSION_NOT_FOUND: "Không tìm thấy phiên bản nhân vật.",

  // Device / Warranty / Firmware
  LED_INSTANCE_NOT_FOUND: "Không tìm thấy thiết bị LED.",
  LED_MODEL_NOT_FOUND: "Không tìm thấy mẫu thiết bị LED.",
  INVALID_DEVICE_QR: "Mã QR thiết bị không hợp lệ hoặc đã sai chữ ký.",
  DEVICE_ALREADY_BOUND: "Thiết bị này đã được liên kết với một tài khoản khác.",
  DEVICE_NOT_BOUND: "Thiết bị chưa được liên kết với tài khoản.",
  DEVICE_OWNERSHIP_MISMATCH: "Thiết bị này không thuộc tài khoản của bạn.",
  WARRANTY_NOT_ACTIVE: "Bảo hành cho thiết bị này chưa được kích hoạt.",
  WARRANTY_EXPIRED: "Thời hạn bảo hành của thiết bị này đã hết.",
  WARRANTY_CLAIM_ALREADY_EXISTS: "Thiết bị này đang có phiếu bảo hành chờ xử lý.",
  WARRANTY_CLAIM_NOT_FOUND: "Không tìm thấy phiếu bảo hành.",
  INVALID_WARRANTY_STATUS_TRANSITION: "Trạng thái phiếu bảo hành đã thay đổi, không thể cập nhật.",

  // Commission
  COMMISSION_NOT_FOUND: "Không tìm thấy yêu cầu thiết kế riêng.",
  COMMISSION_SUBMISSION_NOT_FOUND: "Không tìm thấy bản xem trước của yêu cầu thiết kế.",
  COMMISSION_OWNERSHIP_MISMATCH: "Bạn không có quyền truy cập yêu cầu thiết kế này.",
  INVALID_COMMISSION_RULE_SELECTION: "Tùy chọn cấu hình thiết kế không hợp lệ. Vui lòng chọn lại.",
  PRESET_SELECTION_MISMATCH: "Tùy chọn gói thiết kế không khớp với cấu hình hệ thống.",
  COMMISSION_STAFF_LOCKED: "Chỉ nhân viên phụ trách yêu cầu thiết kế này mới thực hiện được thao tác này.",
  INVALID_COMMISSION_STATUS_TRANSITION:
    "Trạng thái yêu cầu thiết kế đã thay đổi nên thao tác không còn hợp lệ.",
  CHARACTER_TYPE_NOT_ALLOWED_FOR_COMMISSION:
    "Chỉ nhân vật thiết kế theo yêu cầu mới được nộp cho đơn này.",

  // Media / Common
  PAYLOAD_TOO_LARGE: "Tệp tải lên vượt quá dung lượng tối đa cho phép.",
  STORAGE_SERVICE_ERROR: "Không thể tải tệp lên kho lưu trữ. Vui lòng thử lại sau.",
  VALIDATION_FAILED: "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.",
  UNAUTHORIZED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  RESOURCE_NOT_FOUND: "Không tìm thấy dữ liệu yêu cầu.",
  INTERNAL_SERVER_ERROR: "Máy chủ gặp sự cố. Vui lòng thử lại sau.",
};

/** Ánh xạ thông điệp lỗi tiếng Anh phổ biến từ backend / axios / trình duyệt sang tiếng Việt. */
const ENGLISH_MESSAGE_PATTERNS: ReadonlyArray<[pattern: RegExp, message: string]> = [
  [/not supported for staff/i, "Tài khoản nhân viên không đăng nhập bằng Google. Vui lòng dùng email và mật khẩu."],
  [/suspended or deleted/i, "Tài khoản đã bị khoá hoặc không còn hoạt động."],
  [/invalid email or password|bad credentials|wrong password|incorrect password/i, "Email hoặc mật khẩu không đúng."],
  [/account is locked/i, "Tài khoản tạm khoá 15 phút do đăng nhập sai quá nhiều lần."],
  [/not verified/i, "Tài khoản chưa xác thực email. Vui lòng kiểm tra mã OTP trong hộp thư."],
  [/already verified/i, "Email này đã được xác thực. Bạn có thể đăng nhập."],
  [/already registered|email already exists/i, "Email này đã được đăng ký."],
  [/invalid or expired otp|otp.*(invalid|expired)/i, "Mã OTP không đúng hoặc đã hết hạn."],
  [/too many.*otp|max.*otp/i, "Bạn đã nhập sai mã OTP quá số lần cho phép. Vui lòng yêu cầu gửi mã mới."],
  [/cooldown|wait before resending/i, "Vui lòng chờ một lát trước khi gửi lại mã OTP."],
  [/digital products cannot exceed a quantity of 1/i, "Sản phẩm số này đã có trong giỏ hàng (tối đa 1 sản phẩm)."],
  [/already owns this digital product/i, "Bạn đã sở hữu sản phẩm số này trong tài khoản."],
  [/exceeds available stock|insufficient stock|out of stock/i, "Số lượng yêu cầu vượt quá số lượng tồn kho khả dụng."],
  [/warranty.*expired/i, "Thời hạn bảo hành của thiết bị này đã hết."],
  [/warranty.*not active/i, "Bảo hành cho thiết bị này chưa được kích hoạt."],
  [/active warranty|pending warranty|warranty.*already exists/i, "Thiết bị này đang có phiếu bảo hành chờ xử lý."],
  [/file size exceeds|exceeds the server upload limit|payload too large/i, "Tệp tải lên vượt quá dung lượng cho phép."],
  [/unsupported content type|invalid media|invalid file type/i, "Định dạng tệp không được hỗ trợ."],
  [/must be a well-formed email|invalid email/i, "Địa chỉ email không đúng định dạng."],
  [/must not be blank|must not be empty|is required/i, "Vui lòng điền đầy đủ các thông tin bắt buộc."],
  [/network error|failed to fetch|load failed|err_network/i, "Không kết nối được máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại."],
  [/timeout|econnaborted|timed out/i, "Kết nối tới máy chủ quá lâu. Vui lòng thử lại."],
  [/request failed with status code 401|authentication is required/i, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."],
  [/request failed with status code 403|access is denied/i, "Bạn không có quyền thực hiện thao tác này."],
  [/request failed with status code 404/i, "Không tìm thấy dữ liệu yêu cầu."],
  [/request failed with status code 423/i, "Tài khoản tạm khoá 15 phút do đăng nhập sai quá nhiều lần."],
  [/request failed with status code 429/i, "Bạn thao tác quá nhanh. Vui lòng thử lại sau."],
  [/request failed with status code 5\d\d|unexpected error occurred|internal server error/i, "Máy chủ gặp sự cố. Vui lòng thử lại sau."],
];

export function translateEnglishMessage(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (hasVietnameseText(trimmed)) return trimmed;
  for (const [pattern, vi] of ENGLISH_MESSAGE_PATTERNS) {
    if (pattern.test(trimmed)) return vi;
  }
  return null;
}

export interface ExtractedErrorPayload {
  status?: number;
  code?: string;
  message?: string;
  detailMessage?: string;
  errorMessage?: string;
}

/** Trích xuất status/code/message từ cả `ApiError` (openapi-codegen) lẫn `AxiosError` và `Error` thường. */
export function extractErrorPayload(error: unknown): ExtractedErrorPayload {
  if (error instanceof ApiError) {
    const body =
      error.body && typeof error.body === "object"
        ? (error.body as ErrorResponse & { code?: string })
        : undefined;
    const detailMessage = body?.details?.find((d) => typeof d?.message === "string" && d.message.trim())?.message;
    return {
      status: error.status,
      code: typeof body?.code === "string" ? body.code : undefined,
      message: typeof body?.message === "string" ? body.message : undefined,
      detailMessage,
      errorMessage: error.message,
    };
  }

  if (error && typeof error === "object") {
    const maybeAxios = error as {
      response?: { status?: number; data?: unknown };
      status?: number;
      body?: unknown;
      message?: unknown;
      code?: unknown;
    };
    const rawData = maybeAxios.response?.data ?? maybeAxios.body;
    const data = rawData && typeof rawData === "object" ? (rawData as ErrorResponse & { code?: string }) : undefined;
    const status = maybeAxios.response?.status ?? maybeAxios.status;
    const detailMessage = data?.details?.find((d) => typeof d?.message === "string" && d.message.trim())?.message;
    return {
      status: typeof status === "number" ? status : undefined,
      code: typeof data?.code === "string" ? data.code : undefined,
      message: typeof data?.message === "string" ? data.message : undefined,
      detailMessage,
      errorMessage: typeof maybeAxios.message === "string" ? maybeAxios.message : undefined,
    };
  }

  if (typeof error === "string") {
    return { errorMessage: error };
  }

  return {};
}

/**
 * Chuyển mọi lỗi API/mạng sang thông báo tiếng Việt thân thiện cho người dùng.
 * Không bao giờ để lọt câu lỗi tiếng Anh thô ra giao diện.
 */
export function resolveVietnameseApiError(
  error: unknown,
  fallback = "Đã có lỗi xảy ra. Vui lòng thử lại.",
  statusOverrides?: Record<number, string>,
): string {
  const { status, code, message, detailMessage, errorMessage } = extractErrorPayload(error);

  if (code === "INVALID_CREDENTIALS") {
    const translatedSubcase = translateEnglishMessage(message);
    if (translatedSubcase) return translatedSubcase;
    return "Email hoặc mật khẩu không đúng.";
  }

  if (code && BACKEND_ERROR_CODES[code]) {
    // Với VALIDATION_FAILED, ưu tiên thông báo chi tiết nếu đã là tiếng Việt hoặc dịch được.
    if (code === "VALIDATION_FAILED") {
      const translatedDetail = translateEnglishMessage(detailMessage) ?? translateEnglishMessage(message);
      if (translatedDetail) return translatedDetail;
    }
    return BACKEND_ERROR_CODES[code];
  }

  const translatedServer = translateEnglishMessage(message);
  if (translatedServer) return translatedServer;

  const translatedDetail = translateEnglishMessage(detailMessage);
  if (translatedDetail) return translatedDetail;

  if (status && statusOverrides?.[status]) {
    return statusOverrides[status];
  }
  if (status && HTTP_STATUS_MESSAGES[status]) {
    return HTTP_STATUS_MESSAGES[status];
  }

  const translatedError = translateEnglishMessage(errorMessage);
  if (translatedError) return translatedError;

  return fallback;
}

