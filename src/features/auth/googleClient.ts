/**
 * OAuth Web Client ID của dự án, cũng là `default_web_client_id` của app Android. Đây là thông tin công khai (trình
 * duyệt nào mở trang đăng nhập cũng thấy), không phải client secret. Phải trùng `GOOGLE_CLIENT_ID` của backend.
 */
const DEFAULT_CLIENT_ID = "1066549593413-374t8v8jnugmlhje672pscpm3s9crduq.apps.googleusercontent.com";

/** Biến môi trường rỗng (CI truyền biến chưa khai) cũng tính là không ghi đè. */
export const resolveGoogleClientId = (override: string | undefined) => override?.trim() || DEFAULT_CLIENT_ID;

export const GOOGLE_CLIENT_ID = resolveGoogleClientId(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
