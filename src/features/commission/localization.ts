/** Nhãn chuẩn từ các cấu hình cũ; giữ nguyên tên và nội dung tùy chỉnh của quản lý. */
const PRICING_LABELS: Record<string, string> = {
  "Format Type": "Định dạng hiển thị",
  "Matrix Size": "Kích thước ma trận LED",
  "Frame Count": "Số lượng khung hình",
  "Frame Range": "Số lượng khung hình",
  "Custom Design": "Thiết kế tùy chỉnh",
  "Static Image": "Ảnh tĩnh",
  "Static Sprite": "Ảnh tĩnh",
  "Animated GIF": "Ảnh động GIF",
  "Background": "Phông nền",
  "Transparent": "Trong suốt",
  "Color Palette": "Bảng màu",
  "Outline": "Đường viền",
  "Personal Use": "Sử dụng cá nhân",
  "Commercial Use": "Sử dụng thương mại",
  "Source File": "Tệp nguồn",
  "Standard 30 FPS GIF": "GIF tiêu chuẩn 30 khung hình/giây",
};

export function commissionPricingLabel(value?: string | null): string {
  if (!value) return "";
  const label = value.trim();
  return PRICING_LABELS[label] ?? label.replace(
    /\s*\((?:Format Type|Matrix Size|Frame Count|Frame Range|Custom Design|Static Sprite|Color Palette|Outline|Redesign)\)/gi,
    "",
  );
}

export function commissionRoleLabel(role?: string | null): string {
  return ({ STAFF: "Nhân viên", DESIGNER: "Họa sĩ", MANAGER: "Quản lý", ADMIN: "Quản trị viên", CUSTOMER: "Khách hàng", SYSTEM: "Hệ thống" } as Record<string, string>)[role ?? ""] ?? "Người dùng";
}
