import type { MockOrder } from "./types";

type ReviewableOrder = {
  status: MockOrder["status"];
  items: ReadonlyArray<{ productId?: number }>;
};

/**
 * Vị trí các dòng sản phẩm được hiện phần đánh giá. Chỉ đơn hoàn thành mới có, giống điều kiện của BE.
 * BE lưu một đánh giá cho mỗi sản phẩm nên sản phẩm lặp lại chỉ hiện ở dòng đầu tiên.
 */
export function getReviewableItemIndexes(order: ReviewableOrder): Set<number> {
  const indexes = new Set<number>();
  if (order.status !== "COMPLETED" && order.status !== "Completed") return indexes;
  const seen = new Set<number>();
  order.items.forEach(({ productId }, index) => {
    if (!productId || seen.has(productId)) return;
    seen.add(productId);
    indexes.add(index);
  });
  return indexes;
}
