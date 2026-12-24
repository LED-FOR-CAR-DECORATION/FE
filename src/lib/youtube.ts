/** Khớp với quy tắc của backend (YoutubeVideoLink): chỉ nhận link tới một video YouTube cụ thể. */
const YOUTUBE_LINK =
  /^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/]\S*)?$/;

/** Mã video trong link YouTube, hoặc null nếu link trống hay không hợp lệ. */
export function youtubeVideoId(link: string | null | undefined): string | null {
  return link?.trim().match(YOUTUBE_LINK)?.[1] ?? null;
}

/** Lỗi hiển thị khi quản lý nhập link; để trống nghĩa là sản phẩm không có video. */
export function reviewVideoError(link: string): string | null {
  return link.trim() === "" || youtubeVideoId(link)
    ? null
    : "Link video review phải là link YouTube, ví dụ https://www.youtube.com/watch?v=...";
}

/**
 * Giá trị gửi lên khi sửa sản phẩm: không đổi thì bỏ qua để backend giữ nguyên, chuỗi rỗng để xóa video.
 */
export function reviewVideoUpdate(link: string, initial: string): string | undefined {
  return link.trim() === initial.trim() ? undefined : link.trim();
}
