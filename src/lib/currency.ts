/**
 * Định dạng tiền tệ thống nhất theo chuẩn Việt Nam Đồng (VNĐ).
 * Ví dụ: 699000 -> "699.000 VNĐ"
 */
export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined || isNaN(price)) {
    return "0 VNĐ";
  }
  return `${price.toLocaleString("vi-VN")} VNĐ`;
}

/** Giá bán của sản phẩm: 0đ hiện "Miễn phí". Doanh thu, tổng báo cáo và số tiền được giảm vẫn dùng `formatPrice`. */
export function formatProductPrice(price: number | null | undefined): string {
  return price === 0 ? "Miễn phí" : formatPrice(price);
}
