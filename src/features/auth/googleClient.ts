/**
 * OAuth Web Client "Lumintra Web", riêng cho website (app Android dùng client khác). Đây là thông tin công khai (trình
 * duyệt nào mở trang đăng nhập cũng thấy), không phải client secret. Backend phải nhận ID này
 * (`google.client.web-id`).
 */
const DEFAULT_CLIENT_ID = "493460992533-gdmikaivkcmcia68j134sov1l8fnldvv.apps.googleusercontent.com";

/** Biến môi trường rỗng (CI truyền biến chưa khai) cũng tính là không ghi đè. */
export const resolveGoogleClientId = (override: string | undefined) => override?.trim() || DEFAULT_CLIENT_ID;

export const GOOGLE_CLIENT_ID = resolveGoogleClientId(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
