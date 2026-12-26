/** Quy tắc avatar của PUT /api/users/me: URL HTTP(S) tuyệt đối, tối đa 255 ký tự. */
export const AVATAR_URL_MAX_LENGTH = 255;

export const isValidAvatarUrl = (value: string): boolean =>
  /^https?:\/\/\S+$/.test(value) && value.length <= AVATAR_URL_MAX_LENGTH;

/**
 * Avatar gửi kèm PUT /api/users/me. PUT thay toàn bộ hồ sơ, nên không gửi avatar là xóa avatar:
 * - `requested` là chuỗi: avatar mới (đã cắt khoảng trắng); chuỗi rỗng nghĩa là xóa.
 * - `requested` là undefined: giữ avatar đang lưu nếu nó hợp lệ.
 */
export function avatarForUpdate(requested: string | null | undefined, saved: string | null | undefined): string | null {
  if (requested !== undefined) return requested?.trim() || null;
  return saved && isValidAvatarUrl(saved) ? saved : null;
}

export type ProfileImageKind = "avatar" | "cover";

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Tên tệp gửi khi xin URL tải lên. Đặt ngắn, cố định theo loại ảnh để publicUrl trả về
 * luôn dưới 255 ký tự (giới hạn của avatar/ảnh bìa), dù tên tệp gốc dài hay có ký tự lạ.
 */
export function profileImageFileName(kind: ProfileImageKind, file: { name: string; type: string }): string {
  const fromMime = EXTENSION_BY_MIME[file.type.split(";")[0].trim().toLowerCase()];
  const fromName = file.name.toLowerCase().match(/\.(jpe?g|png|webp|gif)$/)?.[1];
  const ext = fromMime ?? (fromName === "jpeg" ? "jpg" : fromName) ?? "png";
  return `${kind}.${ext}`;
}
