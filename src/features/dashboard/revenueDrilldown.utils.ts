import type {
  ManagerOrderAuditDetail,
  RevenueSourceItem,
} from "@/lib/api/dashboard";
import type { CommissionManagementDetail } from "@/features/commission/services/management-commission.api";

export type RevenueSortOption = "newest" | "oldest" | "amount_desc" | "amount_asc";

export const SORT_OPTIONS: Array<{ value: RevenueSortOption; label: string }> = [
  { value: "newest", label: "Mới nhất" },
  { value: "oldest", label: "Cũ nhất" },
  { value: "amount_desc", label: "Giá trị cao → thấp" },
  { value: "amount_asc", label: "Giá trị thấp → cao" },
];

export const CATEGORY_TABS: Array<{ key: string; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "HARDWARE", label: "Phần cứng" },
  { key: "COMMISSION", label: "Yêu cầu thiết kế" },
  { key: "BUNDLE", label: "Bundle" },
  { key: "CHARACTER", label: "Nhân vật" },
  { key: "SUBSCRIPTION", label: "Gói hội viên" },
];

export const CATEGORY_LABELS: Record<string, string> = {
  ALL: "Tổng doanh thu",
  HARDWARE: "Phần cứng",
  LED: "Phần cứng",
  PHYSICAL: "Phần cứng",
  COMMISSION: "Yêu cầu thiết kế",
  BUNDLE: "Bundle",
  CHARACTER: "Nhân vật",
  DIGITAL: "Nhân vật",
  SUBSCRIPTION: "Gói hội viên",
  MIXED: "Đa danh mục",
};

export const CATEGORY_ACCENT_BAR: Record<string, string> = {
  HARDWARE: "#2d6a4f",
  LED: "#2d6a4f",
  PHYSICAL: "#2d6a4f",
  COMMISSION: "#f4a261",
  CHARACTER: "#7c6ee6",
  DIGITAL: "#7c6ee6",
  BUNDLE: "#d99b1e",
  SUBSCRIPTION: "#0284c7",
  MIXED: "#525252",
};

export const GATEWAY_LABELS: Record<string, string> = {
  SEPAY: "SePay (VietQR)",
  VIETQR: "VietQR",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
  MOCK: "Mô phỏng thanh toán",
};

export interface StatusMeta {
  label: string;
  dotClass: string;
  textClass: string;
  badgeClass: string;
}

const STATUS_META: Record<string, StatusMeta> = {
  COMPLETED: {
    label: "Hoàn thành",
    dotClass: "bg-emerald-600",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  DELIVERED: {
    label: "Đã giao hàng",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  PAID: {
    label: "Đã thanh toán",
    dotClass: "bg-emerald-600",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  SUCCESS: {
    label: "Đã thanh toán",
    dotClass: "bg-emerald-600",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  PARTIALLY_FULFILLED: {
    label: "Đã cấp nhân vật số",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  PREVIEW_DELIVERED: {
    label: "Đã gửi xem trước",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  SHIPPING: {
    label: "Đang giao",
    dotClass: "bg-sky-500",
    textClass: "text-sky-800",
    badgeClass: "bg-sky-50 text-sky-900 border-sky-300",
  },
  IN_PROGRESS: {
    label: "Đang thiết kế",
    dotClass: "bg-sky-500",
    textClass: "text-sky-800",
    badgeClass: "bg-sky-50 text-sky-900 border-sky-300",
  },
  PROCESSING: {
    label: "Đang xử lý",
    dotClass: "bg-amber-500",
    textClass: "text-amber-800",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  PENDING_REVIEW: {
    label: "Chờ duyệt",
    dotClass: "bg-amber-500",
    textClass: "text-amber-800",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  PENDING_PAYMENT: {
    label: "Chờ thanh toán",
    dotClass: "bg-amber-500",
    textClass: "text-amber-800",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  AWAITING_CUSTOMER_REVIEW: {
    label: "Chờ khách duyệt",
    dotClass: "bg-amber-500",
    textClass: "text-amber-800",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  AWAITING_EXTRA_PAYMENT: {
    label: "Chờ phí phụ thu",
    dotClass: "bg-amber-500",
    textClass: "text-amber-800",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  ASSIGNED: {
    label: "Đã phân công",
    dotClass: "bg-violet-500",
    textClass: "text-violet-800",
    badgeClass: "bg-violet-50 text-violet-900 border-violet-300",
  },
  INTERNAL_REVIEW: {
    label: "Duyệt nội bộ",
    dotClass: "bg-violet-500",
    textClass: "text-violet-800",
    badgeClass: "bg-violet-50 text-violet-900 border-violet-300",
  },
  INTERNAL_REVISION_REQUIRED: {
    label: "Sửa nội bộ",
    dotClass: "bg-orange-500",
    textClass: "text-orange-800",
    badgeClass: "bg-orange-50 text-orange-900 border-orange-300",
  },
  REVISION_REQUESTED: {
    label: "Yêu cầu sửa",
    dotClass: "bg-orange-500",
    textClass: "text-orange-800",
    badgeClass: "bg-orange-50 text-orange-900 border-orange-300",
  },
  CANCELED: {
    label: "Đã hủy",
    dotClass: "bg-red-500",
    textClass: "text-red-800",
    badgeClass: "bg-red-50 text-red-900 border-red-300",
  },
  CANCELLED: {
    label: "Đã hủy",
    dotClass: "bg-red-500",
    textClass: "text-red-800",
    badgeClass: "bg-red-50 text-red-900 border-red-300",
  },
  DELIVERY_FAILED: {
    label: "Giao thất bại",
    dotClass: "bg-red-500",
    textClass: "text-red-800",
    badgeClass: "bg-red-50 text-red-900 border-red-300",
  },
  EXPIRED: {
    label: "Hết hạn",
    dotClass: "bg-neutral-400",
    textClass: "text-neutral-700",
    badgeClass: "bg-neutral-100 text-neutral-800 border-neutral-300",
  },
  REFUNDED: {
    label: "Đã hoàn tiền",
    dotClass: "bg-neutral-400",
    textClass: "text-neutral-700",
    badgeClass: "bg-neutral-100 text-neutral-800 border-neutral-300",
  },
};

const REPORTING_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const COMPACT_TIME_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const COMPACT_DATE_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function getStatusMeta(status: string): StatusMeta {
  return (
    STATUS_META[status] ?? {
      label: status,
      dotClass: "bg-neutral-400",
      textClass: "text-neutral-700",
      badgeClass: "bg-neutral-100 text-neutral-800 border-neutral-300",
    }
  );
}

export function resolveAccentBarColor(category: string): string {
  return CATEGORY_ACCENT_BAR[category] ?? "#525252";
}

export function resolveCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function toReportingDateIso(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return REPORTING_DATE_FORMATTER.format(d);
}

export function formatShortDateLabel(isoDate: string, includeYear = false): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return includeYear ? `${parts[2]}/${parts[1]}/${parts[0]}` : `${parts[2]}/${parts[1]}`;
}

export function formatDateTimeCompact(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${COMPACT_TIME_FORMATTER.format(d)} · ${COMPACT_DATE_FORMATTER.format(d)}`;
}

export function formatCustomerDisplay(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const rawName = (name ?? "").trim();
  const cleanEmail = (email ?? "").trim();
  const cleanName =
    cleanEmail && rawName.toLowerCase() === "khách hàng" ? "" : rawName;

  if (cleanName && cleanEmail) return `${cleanName} · ${cleanEmail}`;
  if (cleanName) return cleanName;
  if (cleanEmail) return cleanEmail;
  return "Khách vãng lai";
}

export interface RevenueFilterParams {
  date?: string | null;
  status?: string;
  search?: string;
  sortBy?: RevenueSortOption;
}

export function filterRevenueItems(
  items: RevenueSourceItem[],
  { date, status, search }: Omit<RevenueFilterParams, "sortBy">,
): RevenueSourceItem[] {
  const q = (search ?? "").trim().toLowerCase();
  const normalizedStatus = status && status !== "ALL" ? status : null;

  return items.filter((item) => {
    if (date && toReportingDateIso(item.createdAt) !== date) {
      return false;
    }
    if (normalizedStatus && item.status !== normalizedStatus) {
      return false;
    }
    if (q) {
      const matches =
        item.referenceCode.toLowerCase().includes(q) ||
        String(item.referenceId).includes(q) ||
        (item.customerName ?? "").toLowerCase().includes(q) ||
        (item.customerEmail ?? "").toLowerCase().includes(q) ||
        (item.itemName ?? "").toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });
}

function getTimestampMs(iso: string | null): number {
  if (!iso) return 0;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : 0;
}

export function filterAndSortRevenueItems(
  items: RevenueSourceItem[],
  { date, status, search, sortBy = "newest" }: RevenueFilterParams,
): RevenueSourceItem[] {
  const filtered = filterRevenueItems(items, { date, status, search });
  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "oldest": {
        const diff = getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt);
        return diff !== 0 ? diff : a.referenceId - b.referenceId;
      }
      case "amount_desc": {
        const diff = (b.contributionAmount || 0) - (a.contributionAmount || 0);
        return diff !== 0 ? diff : b.referenceId - a.referenceId;
      }
      case "amount_asc": {
        const diff = (a.contributionAmount || 0) - (b.contributionAmount || 0);
        return diff !== 0 ? diff : a.referenceId - b.referenceId;
      }
      case "newest":
      default: {
        const diff = getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
        return diff !== 0 ? diff : b.referenceId - a.referenceId;
      }
    }
  });
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRevenueCsv(
  items: RevenueSourceItem[],
  orderDetails: Record<number, ManagerOrderAuditDetail>,
  commissionDetails: Record<number, CommissionManagementDetail>,
): string {
  const headers = [
    "Mã đơn",
    "Nguồn",
    "Danh mục",
    "Sản phẩm / Tiêu đề",
    "Số đơn vị",
    "Trạng thái",
    "Khách hàng",
    "Email",
    "Thời gian",
    "Doanh thu (VND)",
    "Mã tham chiếu SePay",
    "Phí ship (VND)",
    "Khấu trừ / Phụ phí (VND)",
  ];

  const rows = items.map((item) => {
    const isOrder = item.sourceType === "ORDER";
    const orderDetail = isOrder ? orderDetails[item.referenceId] : undefined;
    const commDetail = !isOrder ? commissionDetails[item.referenceId] : undefined;

    const sepayRef = isOrder
      ? (orderDetail?.paymentCode ?? "")
      : (commDetail?.activePaymentCode ?? "");
    const shippingFee =
      isOrder && orderDetail?.shippingFee != null
        ? String(Math.round(orderDetail.shippingFee))
        : "";

    let adjustment = "";
    if (isOrder && orderDetail) {
      const diff =
        (orderDetail.totalAmount ?? 0) -
        ((orderDetail.subtotal ?? 0) + (orderDetail.shippingFee ?? 0));
      if (Math.abs(diff) >= 1) {
        adjustment = diff > 0 ? `+${Math.round(diff)}` : `${Math.round(diff)}`;
      } else {
        adjustment = "0";
      }
    } else if (!isOrder && commDetail) {
      const extra = commDetail.extraRevisionFee ?? 0;
      adjustment = extra > 0 ? `+${Math.round(extra)}` : "0";
    }

    const rawName = (item.customerName ?? "").trim();
    const cleanCustomerName =
      item.customerEmail && rawName.toLowerCase() === "khách hàng" ? "" : rawName;

    return [
      item.referenceCode,
      isOrder ? "Store" : "Commission",
      resolveCategoryLabel(item.category),
      item.itemName,
      item.quantity,
      getStatusMeta(item.status).label,
      cleanCustomerName,
      item.customerEmail ?? "",
      formatDateTimeCompact(item.createdAt),
      Math.round(item.contributionAmount || 0),
      sepayRef,
      shippingFee,
      adjustment,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return `\uFEFF${[headers.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`;
}

export function downloadRevenueCsv(csvContent: string, filename: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
