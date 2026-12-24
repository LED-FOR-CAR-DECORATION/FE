const CHARACTER_IMAGE_SOURCE = "https://cdn.lumintra.shop/characters/";
const CHARACTER_IMAGE_ROUTE = "/character-images/";
const IMAGE_EXTENSION = /\.(?:jpe?g|png|gif|webp)$/i;

/**
 * Ảnh hiển thị ở cửa hàng: ảnh nhân vật đi qua `/character-images`, nơi đổi sang WebP, để khách lưu ảnh từ trang chỉ
 * nhận được WebP. Ảnh khác (LED, gói hội viên...) giữ nguyên.
 */
export function storeImageUrl(url: string): string;
export function storeImageUrl(url: string | null | undefined): string | undefined;
export function storeImageUrl(url: string | null | undefined): string | undefined {
  if (!url?.startsWith(CHARACTER_IMAGE_SOURCE)) return url ?? undefined;
  const path = new URL(url).pathname.slice("/characters/".length);
  return IMAGE_EXTENSION.test(path) ? `${CHARACTER_IMAGE_ROUTE}${path}.webp` : url;
}

/** Ảnh gốc ứng với một đường dẫn `/character-images/...`, hoặc null nếu đường dẫn không trỏ tới ảnh nhân vật. */
export function characterImageSource(pathname: string): URL | null {
  if (!pathname.startsWith(CHARACTER_IMAGE_ROUTE) || !pathname.endsWith(".webp")) return null;
  const path = pathname.slice(CHARACTER_IMAGE_ROUTE.length, -".webp".length);
  // Ghép chuỗi rồi mới phân tích để "..", "//" hay tên máy chủ khác không thoát khỏi thư mục nhân vật.
  if (!URL.canParse(CHARACTER_IMAGE_SOURCE + path)) return null;
  const source = new URL(CHARACTER_IMAGE_SOURCE + path);
  return source.href.startsWith(CHARACTER_IMAGE_SOURCE) && IMAGE_EXTENSION.test(source.pathname) ? source : null;
}
