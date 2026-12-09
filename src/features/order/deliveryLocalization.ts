const DELIVERY_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ bàn giao vận chuyển",
  IDLE: "Chờ điều phối tài xế",
  CREATED: "Đã tạo vận đơn",
  ASSIGNING: "Đang tìm tài xế",
  ASSIGNING_DRIVER: "Đang tìm tài xế",
  ASSIGNED: "Đã gán tài xế",
  ACCEPTED: "Tài xế đã nhận đơn",
  PICKING_UP: "Tài xế đang đến lấy hàng",
  PICKED_UP: "Tài xế đã lấy hàng",
  "PICKED UP": "Tài xế đã lấy hàng",
  SHIPPING: "Đang vận chuyển",
  "IN PROCESS": "Đang vận chuyển",
  IN_PROCESS: "Đang vận chuyển",
  "IN TRANSIT": "Đang trung chuyển",
  IN_TRANSIT: "Đang trung chuyển",
  DRIVING: "Tài xế đang di chuyển",
  "OUT FOR DELIVERY": "Đang giao hàng",
  OUT_FOR_DELIVERY: "Đang giao hàng",
  DELIVERED: "Giao hàng thành công",
  COMPLETED: "Giao hàng thành công",
  FAILED: "Giao hàng thất bại",
  DELIVERY_FAILED: "Giao hàng thất bại",
  EXCEPTION: "Giao hàng gặp sự cố",
  RETURNED: "Đã hoàn trả hàng",
  CANCELED: "Vận đơn đã bị hủy",
  CANCELLED: "Vận đơn đã bị hủy",
};

const EXACT_FAILURE_REASON_TRANSLATIONS: Record<string, string> = {
  "auto cancel, no driver accepted": "Tự động hủy đơn, không có tài xế nhận đơn",
  "auto cancel - no driver accepted": "Tự động hủy đơn, không có tài xế nhận đơn",
  "no driver accepted": "Không có tài xế nhận đơn",
  "no driver found": "Không tìm thấy tài xế nhận đơn",
  "driver not found": "Không tìm thấy tài xế nhận đơn",
  "driver cancelled": "Tài xế đã hủy chuyến",
  "driver canceled": "Tài xế đã hủy chuyến",
  "driver cancel": "Tài xế đã hủy chuyến",
  "customer cancelled": "Khách hàng đã hủy đơn",
  "customer canceled": "Khách hàng đã hủy đơn",
  "user cancelled": "Người đặt đã hủy đơn",
  "user canceled": "Người đặt đã hủy đơn",
  "sender cancelled": "Người gửi đã hủy đơn",
  "sender canceled": "Người gửi đã hủy đơn",
  "customer refused": "Khách hàng từ chối nhận hàng",
  "recipient refused": "Người nhận từ chối nhận hàng",
  "customer rejected": "Khách hàng từ chối nhận hàng",
  "cannot contact recipient": "Không liên lạc được với người nhận",
  "cannot contact receiver": "Không liên lạc được với người nhận",
  "cannot contact customer": "Không liên lạc được với khách hàng",
  "unable to contact recipient": "Không liên lạc được với người nhận",
  "unable to contact receiver": "Không liên lạc được với người nhận",
  "unreachable": "Không liên lạc được với người nhận",
  "wrong address": "Địa chỉ giao hàng không chính xác",
  "invalid address": "Địa chỉ giao hàng không hợp lệ",
  "shop closed": "Cửa hàng / Điểm lấy hàng đang đóng cửa",
  "customer rescheduled": "Khách hàng hẹn giao lại",
  "ahamove delivery failed": "Giao hàng qua AhaMove thất bại",
  "ahamove: cancelled": "Đơn vận chuyển AhaMove đã bị hủy",
  "ahamove: canceled": "Đơn vận chuyển AhaMove đã bị hủy",
  "ahamove: failed": "Giao hàng qua AhaMove thất bại",
  "ahamove: delivery_failed": "Giao hàng qua AhaMove thất bại",
  "ahamove: returned": "Đơn hàng AhaMove đã hoàn trả",
  "ahamove: lost": "Thất lạc kiện hàng trên AhaMove",
  "ahamove: damaged": "Kiện hàng bị hư hỏng trên AhaMove",
};

const PATTERN_FAILURE_TRANSLATIONS: Array<[RegExp, string]> = [
  [/auto\s*cancel.*no\s*driver/i, "Tự động hủy đơn, không có tài xế nhận đơn"],
  [/no\s*driver\s*(accepted|found|available)/i, "Không có tài xế nhận đơn"],
  [/cannot\s*contact\s*(recipient|receiver|customer)/i, "Không liên lạc được với người nhận"],
  [/(recipient|customer)\s*(refused|rejected)/i, "Người nhận từ chối nhận hàng"],
  [/wrong\s*address|invalid\s*address/i, "Địa chỉ giao hàng không chính xác"],
  [/^ahamove:\s*(.+)$/i, "Sự cố AhaMove"],
];

/** Converts BE / AhaMove delivery status codes into Vietnamese display text. */
export function formatDeliveryStatusLabel(
  rawStatus?: string | null,
  fallbackStatus?: string | null,
): string {
  const candidates = [rawStatus, fallbackStatus];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) continue;
    const upper = trimmed.toUpperCase();
    if (DELIVERY_STATUS_LABELS[upper]) {
      return DELIVERY_STATUS_LABELS[upper];
    }
    const normalizedUnderscore = upper.replace(/-/g, "_").replace(/\s+/g, "_");
    if (DELIVERY_STATUS_LABELS[normalizedUnderscore]) {
      return DELIVERY_STATUS_LABELS[normalizedUnderscore];
    }
  }
  return rawStatus?.trim() || fallbackStatus?.trim() || "Đang cập nhật";
}

/**
 * Translates common English AhaMove webhook cancel/fail comments into Vietnamese
 * while keeping custom Vietnamese driver/staff notes intact.
 */
export function formatDeliveryFailureReason(reason?: string | null): string | undefined {
  const trimmed = reason?.trim();
  if (!trimmed) return undefined;

  const lower = trimmed.toLowerCase();
  if (EXACT_FAILURE_REASON_TRANSLATIONS[lower]) {
    return EXACT_FAILURE_REASON_TRANSLATIONS[lower];
  }

  for (const [pattern, translation] of PATTERN_FAILURE_TRANSLATIONS) {
    if (pattern.test(trimmed)) {
      if (translation === "Sự cố AhaMove") {
        const suffix = trimmed.replace(/^ahamove:\s*/i, "").trim();
        const mappedSuffix = DELIVERY_STATUS_LABELS[suffix.toUpperCase()];
        return mappedSuffix ? `AhaMove: ${mappedSuffix}` : trimmed;
      }
      return translation;
    }
  }

  return trimmed;
}
