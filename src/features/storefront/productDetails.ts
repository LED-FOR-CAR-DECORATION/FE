import type { CatalogProduct } from "@/features/cart/catalog";

export interface DetailText {
  title: string;
  text: string;
}

const clean = (value?: string | null) => value?.trim() ?? "";

/** Các đoạn mô tả BE có cho sản phẩm, bỏ đoạn trống và đoạn lặp lại y nguyên. */
export function productDetailTexts(item: CatalogProduct): DetailText[] {
  const candidates: DetailText[] = [
    { title: "Giới thiệu sản phẩm", text: clean(item.description) },
    { title: "Về bundle", text: clean(item.bundleDetails?.description) },
    { title: "Về nhân vật", text: clean(item.characterDetails?.description) },
    { title: "Quyền lợi của gói", text: clean(item.subscriptionDetails?.perksDescription) },
  ];
  const seen = new Set<string>();
  return candidates.filter(({ text }) => {
    if (!text || seen.has(text)) return false;
    seen.add(text);
    return true;
  });
}

/** Thẻ phân loại có phần giải thích. */
export function describedTags(item: CatalogProduct): { name: string; description: string }[] {
  return (item.tags ?? [])
    .map((tag) => ({ name: clean(tag.name), description: clean(tag.description) }))
    .filter((tag) => tag.name && tag.description);
}

const formatDateTime = (iso?: string | null) => {
  const time = iso ? new Date(iso) : null;
  return time && !Number.isNaN(time.getTime())
    ? time.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "";
};

/** Thời gian áp dụng giá bundle; chuỗi rỗng khi bundle không giới hạn thời gian. */
export function bundlePeriodText(bundle?: { startAt?: string | null; endAt?: string | null }): string {
  const start = formatDateTime(bundle?.startAt);
  const end = formatDateTime(bundle?.endAt);
  if (start && end) return `${start} đến ${end}`;
  if (start) return `Từ ${start}`;
  return end ? `Đến ${end}` : "";
}
