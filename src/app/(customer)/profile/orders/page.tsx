"use client";

import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import { useOrders } from "@/features/order/context/OrderContext";
import type { MockOrder, OrderStatus } from "@/features/order/types";
import { getOrderFulfillment, isCharacterOnlyOrder } from "@/features/order/fulfillment";
import { formatPrice } from "@/lib/currency";
import {
  CheckCircle,
  Clock,
  Eye,
  HelpCircle,
  Loader2,
  Package,
  Search,
  Store,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Pagination from "@/components/ui/Pagination";
import { useAdaptiveListRows } from "@/hooks/useAdaptiveListRows";
import { scrollToTop, usePageParam } from "@/hooks/usePageParam";
import { CancelOrderDialog, ConfirmReceivedDialog } from "@/features/order/components/OrderActionDialogs";
import { ROUTES, orderPath } from "@/config/routes";

type ShopeeTabKey =
  | "ALL"
  | "PENDING_PAYMENT"
  | "PROCESSING"
  | "SHIPPING"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELED"
  | "RETURN_REFUND";

const SHOPEE_TABS: Array<{ key: ShopeeTabKey; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
  { key: "PROCESSING", label: "Chờ đóng hàng" },
  { key: "SHIPPING", label: "Vận chuyển" },
  { key: "DELIVERED", label: "Chờ giao hàng" },
  { key: "COMPLETED", label: "Hoàn thành" },
  { key: "CANCELED", label: "Đã hủy" },
  { key: "RETURN_REFUND", label: "Trả hàng/Hoàn tiền" },
];

function normalizeStatusToTab(order: MockOrder): ShopeeTabKey {
  if (isCharacterOnlyOrder(order) && order.paymentStatus === "Paid") {
    return "COMPLETED";
  }

  switch (order.status) {
    case "PENDING_PAYMENT":
    case "PendingPayment":
    case "Pending":
      return "PENDING_PAYMENT";
    case "PROCESSING":
    case "PARTIALLY_FULFILLED":
    case "Preparing":
    case "Confirmed":
    case "HandedOver":
      return "PROCESSING";
    case "SHIPPING":
    case "Shipping":
      return "SHIPPING";
    case "DELIVERED":
    case "Delivered":
      return "DELIVERED";
    case "COMPLETED":
    case "Completed":
      return "COMPLETED";
    case "CANCELED":
    case "Cancelled":
      return "CANCELED";
    case "REFUND":
    case "REFUNDED":
    case "DELIVERY_FAILED":
      return "RETURN_REFUND";
    default:
      return "ALL";
  }
}

function getHeaderStatusInfo(order: MockOrder): {
  deliveryText: string;
  statusText: string;
  statusColor: string;
  isSuccessDelivery: boolean;
} {
  if (isCharacterOnlyOrder(order) && order.paymentStatus === "Paid") {
    const fulfillment = getOrderFulfillment(order);
    const deliveryText =
      fulfillment.hasSubscription && fulfillment.hasCharacter
        ? "Đã kích hoạt gói hội viên & cấp nhân vật"
        : fulfillment.hasSubscription
          ? "Đã kích hoạt gói hội viên"
          : "Đã cấp nhân vật vào thư viện";
    return {
      deliveryText,
      statusText: "HOÀN THÀNH",
      statusColor: "text-[#155e59]",
      isSuccessDelivery: true,
    };
  }

  const map: Record<
    OrderStatus,
    { deliveryText: string; statusText: string; statusColor: string; isSuccessDelivery?: boolean }
  > = {
    PENDING_PAYMENT: {
      deliveryText: "Chờ khách hàng thanh toán",
      statusText: "CHỜ THANH TOÁN",
      statusColor: "text-amber-600",
    },
    PROCESSING: {
      deliveryText: "Người bán đang chuẩn bị hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      statusColor: "text-blue-600",
    },
    PARTIALLY_FULFILLED: {
      deliveryText: "Đã cấp nhân vật · Chờ đóng gói hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      statusColor: "text-blue-600",
    },
    SHIPPING: {
      deliveryText: "Đơn hàng đang trên đường giao đến bạn",
      statusText: "ĐANG VẬN CHUYỂN",
      statusColor: "text-indigo-600",
    },
    DELIVERED: {
      deliveryText: "Giao hàng thành công",
      statusText: "ĐÃ GIAO HÀNG",
      statusColor: "text-emerald-600",
      isSuccessDelivery: true,
    },
    COMPLETED: {
      deliveryText: "Giao hàng thành công",
      statusText: "HOÀN THÀNH",
      statusColor: "text-[#155e59]",
      isSuccessDelivery: true,
    },
    DELIVERY_FAILED: {
      deliveryText: "Giao hàng không thành công",
      statusText: "GIAO THẤT BẠI",
      statusColor: "text-orange-600",
    },
    REFUND: {
      deliveryText: "Đơn hàng đang chờ cửa hàng chuyển khoản hoàn tiền",
      statusText: "CHỜ HOÀN TIỀN",
      statusColor: "text-amber-700",
    },
    REFUNDED: {
      deliveryText: "Đơn hàng đã được hoàn tiền",
      statusText: "ĐÃ HOÀN TIỀN",
      statusColor: "text-gray-600",
    },
    CANCELED: {
      deliveryText: "Đơn hàng đã bị hủy",
      statusText: "ĐÃ HỦY",
      statusColor: "text-red-600",
    },
    PendingPayment: {
      deliveryText: "Chờ khách hàng thanh toán",
      statusText: "CHỜ THANH TOÁN",
      statusColor: "text-amber-600",
    },
    Pending: {
      deliveryText: "Chờ khách hàng thanh toán",
      statusText: "CHỜ THANH TOÁN",
      statusColor: "text-amber-600",
    },
    Preparing: {
      deliveryText: "Người bán đang chuẩn bị hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      statusColor: "text-blue-600",
    },
    Confirmed: {
      deliveryText: "Người bán đang chuẩn bị hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      statusColor: "text-blue-600",
    },
    HandedOver: {
      deliveryText: "Đã cấp nhân vật · Chờ đóng gói hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      statusColor: "text-blue-600",
    },
    Shipping: {
      deliveryText: "Đơn hàng đang trên đường giao đến bạn",
      statusText: "ĐANG VẬN CHUYỂN",
      statusColor: "text-indigo-600",
    },
    Delivered: {
      deliveryText: "Giao hàng thành công",
      statusText: "ĐÃ GIAO HÀNG",
      statusColor: "text-emerald-600",
      isSuccessDelivery: true,
    },
    Completed: {
      deliveryText: "Giao hàng thành công",
      statusText: "HOÀN THÀNH",
      statusColor: "text-[#155e59]",
      isSuccessDelivery: true,
    },
    Cancelled: {
      deliveryText: "Đơn hàng đã bị hủy",
      statusText: "ĐÃ HỦY",
      statusColor: "text-red-600",
    },
  };

  const info = map[order.status] ?? {
    deliveryText: "Đang cập nhật",
    statusText: String(order.status),
    statusColor: "text-gray-700",
  };

  return {
    deliveryText: info.deliveryText,
    statusText: info.statusText,
    statusColor: info.statusColor,
    isSuccessDelivery: Boolean(info.isSuccessDelivery),
  };
}

function renderDeliveryStatusIcon(order: MockOrder) {
  if (isCharacterOnlyOrder(order) && order.paymentStatus === "Paid") {
    return <CheckCircle size={13} />;
  }

  switch (order.status) {
    case "SHIPPING":
    case "Shipping":
    case "DELIVERED":
    case "Delivered":
    case "DELIVERY_FAILED":
    case "COMPLETED":
    case "Completed":
      return <Truck size={13} />;
    case "PENDING_PAYMENT":
    case "PendingPayment":
    case "Pending":
    case "REFUND":
      return <Clock size={13} />;
    case "PROCESSING":
    case "PARTIALLY_FULFILLED":
    case "Preparing":
    case "Confirmed":
    case "HandedOver":
      return <Package size={13} />;
    case "CANCELED":
    case "Cancelled":
      return <X size={13} />;
    default:
      return null;
  }
}

function getFooterHint(order: MockOrder): string {
  if (isCharacterOnlyOrder(order) && order.paymentStatus === "Paid") {
    const fulfillment = getOrderFulfillment(order);
    if (fulfillment.hasSubscription && fulfillment.hasCharacter) {
      return "Gói hội viên và nhân vật kỹ thuật số đã được mở khóa trong tài khoản của bạn.";
    }
    if (fulfillment.hasSubscription) {
      return "Gói hội viên đã được kích hoạt trong tài khoản của bạn.";
    }
    return "Nhân vật kỹ thuật số đã được mở khóa trong Thư viện của bạn.";
  }
  switch (order.status) {
    case "PENDING_PAYMENT":
    case "PendingPayment":
    case "Pending":
      return "Vui lòng hoàn tất thanh toán để đơn hàng được xác nhận và xử lý.";
    case "PROCESSING":
    case "PARTIALLY_FULFILLED":
    case "Preparing":
    case "Confirmed":
      return "Cửa hàng đang kiểm tra và đóng gói sản phẩm để bàn giao đơn vị vận chuyển.";
    case "SHIPPING":
    case "Shipping":
      return "Theo dõi hành trình giao hàng trong trang chi tiết đơn hàng.";
    case "DELIVERED":
    case "Delivered":
      return "Vui lòng bấm \"Đã nhận hàng\" nếu bạn đã kiểm tra và hài lòng với sản phẩm.";
    case "COMPLETED":
    case "Completed":
      return "Cảm ơn bạn đã mua sắm tại LUMINTRA!";
    case "CANCELED":
    case "Cancelled":
      return "Đơn hàng đã được hủy và tồn kho đã được hoàn lại.";
    case "REFUND":
      return "Đơn hàng đã chuyển sang chờ hoàn tiền. Cửa hàng sẽ liên hệ với bạn để chuyển khoản hoàn tiền.";
    case "REFUNDED":
      return "Đơn hàng đã được hoàn tiền thành công.";
    default:
      return "";
  }
}

function getProductTypeLabel(productType: string): string {
  switch (productType) {
    case "CHARACTER":
      return "Nhân vật kỹ thuật số";
    case "SUBSCRIPTION":
      return "Gói hội viên";
    case "BUNDLE":
      return "Bộ sản phẩm (Bundle)";
    case "LED_MODEL":
    default:
      return "Bảng LED vật lý";
  }
}

function canCancelOrder(order: MockOrder): boolean {
  const cancellableStatus =
    order.status === "PENDING_PAYMENT" ||
    order.status === "PROCESSING" ||
    order.status === "PendingPayment" ||
    order.status === "Pending" ||
    order.status === "Preparing" ||
    order.status === "Confirmed";
  return cancellableStatus && !(isCharacterOnlyOrder(order) && order.paymentStatus === "Paid");
}

export default function OrderHistoryPage() {
  const { orders, isLoading, confirmOrderDelivery, cancelCustomerOrder } = useOrders();
  const [activeTab, setActiveTab] = useState<ShopeeTabKey>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState("");
  const [cancelTargetOrder, setCancelTargetOrder] = useState<MockOrder | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const { rows: ordersPageSize, ready } = useAdaptiveListRows({
    estimatedRowHeight: 168,
    chromeHeight: 332,
    minRows: 2,
    maxRows: 4,
    defaultRows: 2,
  });

  const tabCounts = useMemo(() => {
    const counts: Record<ShopeeTabKey, number> = {
      ALL: orders.length,
      PENDING_PAYMENT: 0,
      PROCESSING: 0,
      SHIPPING: 0,
      DELIVERED: 0,
      COMPLETED: 0,
      CANCELED: 0,
      RETURN_REFUND: 0,
    };
    for (const order of orders) {
      const tab = normalizeStatusToTab(order);
      if (tab !== "ALL") {
        counts[tab] += 1;
      }
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (activeTab !== "ALL" && normalizeStatusToTab(order) !== activeTab) {
        return false;
      }
      if (q) {
        const idMatch = order.id.toLowerCase().includes(q) || `#${order.id}`.toLowerCase().includes(q);
        const itemMatch = order.items.some((item) => item.name.toLowerCase().includes(q));
        if (!idMatch && !itemMatch) return false;
      }
      return true;
    });
  }, [orders, activeTab, searchQuery]);

  const [page, setPage] = usePageParam();
  const listTopRef = useRef<HTMLDivElement>(null);
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedOrders = useMemo(
    () => filteredOrders.slice((currentPage - 1) * ordersPageSize, currentPage * ordersPageSize),
    [filteredOrders, currentPage, ordersPageSize],
  );
  useEffect(() => {
    if (!isLoading && ready && page > totalPages) {
      setPage(totalPages);
    }
  }, [isLoading, ready, page, totalPages, setPage]);
  // Đổi tab hoặc từ khoá thì quay về trang 1 (bỏ qua lần render đầu để giữ ?page= trên URL).
  const filterKey = `${activeTab}|${searchQuery}`;
  const previousFilterKey = useRef(filterKey);
  useEffect(() => {
    if (previousFilterKey.current === filterKey) return;
    previousFilterKey.current = filterKey;
    setPage(1);
  }, [filterKey, setPage]);
  const changePage = (next: number) => {
    setPage(next);
    scrollToTop(listTopRef.current);
  };

  const handleConfirmOrder = async (orderId: string) => {
    setConfirmingId(orderId);
    setConfirmError("");
    try {
      await confirmOrderDelivery(orderId);
      setConfirmTargetId(null);
    } catch (err) {
      setConfirmError(err instanceof Error ? err.message : "Xác nhận nhận hàng thất bại.");
    } finally {
      setConfirmingId(null);
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelTargetOrder) return;
    setIsCancelling(true);
    setCancelError("");
    try {
      await cancelCustomerOrder(cancelTargetOrder.id, cancelReason);
      setCancelTargetOrder(null);
      setCancelReason("");
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Hủy đơn hàng thất bại.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 text-text-main lg:py-3">
        <div className="flex w-full flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>

          {/* Right Main Purchase Section */}
          <section className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
            <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 border-b-2 border-black pb-2">
              <div className="min-w-0">
                <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
                  Lịch sử đơn mua ({orders.length})
                </h1>
                <p className="text-xs font-medium text-text-muted">
                  Theo dõi trạng thái thanh toán, vận chuyển và lịch sử đơn hàng của bạn.
                </p>
              </div>
            </div>

            {/* Neo-Brutalist Filter Tabs + Search Bar */}
            <div className="neo-box-no-hover flex shrink-0 flex-col gap-2 bg-white p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {SHOPEE_TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  const count = tabCounts[tab.key];
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 py-1 text-xs uppercase transition-transform hover:-translate-y-0.5 ${
                        isActive
                          ? "bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                          : "bg-white font-bold text-black hover:bg-gray-50"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {count > 0 && (
                        <span className="border border-black bg-white px-1 py-0.2 font-mono text-[10px] font-black text-black">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative flex items-center border-2 border-black bg-[#f7fbf8] px-3 py-1.5 focus-within:bg-white">
                <Search size={15} className="shrink-0 text-black" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm theo mã đơn hàng hoặc tên sản phẩm..."
                  className="w-full bg-transparent px-2.5 text-xs font-bold text-black placeholder:font-normal placeholder:text-gray-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-0.5 text-black/60 hover:text-black"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Orders List */}
            {isLoading || !ready ? (
              <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col items-center justify-center bg-white py-12 text-text-muted">
                <Loader2 size={26} className="animate-spin text-primary-ink" />
                <p className="mt-2.5 text-xs font-black uppercase">Đang tải đơn hàng của bạn...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col items-center justify-center bg-white p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center border-2 border-black bg-[#f7fbf8] text-black/40">
                  <Package size={28} />
                </div>
                <p className="mt-3 text-sm font-black uppercase text-black">Chưa có đơn hàng</p>
                <p className="mt-1 text-xs font-medium text-text-muted">
                  {searchQuery
                    ? "Không tìm thấy đơn hàng khớp với từ khóa của bạn."
                    : "Chưa có đơn hàng nào trong mục này."}
                </p>
                <Link
                  href={ROUTES.products}
                  className="btn-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black uppercase"
                >
                  <Store size={14} /> Khám phá cửa hàng
                </Link>
              </div>
            ) : (
              <>
                <div ref={listTopRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {pagedOrders.map((order) => {
                    const statusInfo = getHeaderStatusInfo(order);
                    const footerHint = getFooterHint(order);
                    const isPendingPayment =
                      (order.status === "PENDING_PAYMENT" ||
                        order.status === "PendingPayment" ||
                        order.status === "Pending") &&
                      order.paymentStatus !== "Paid";
                    const isDelivered = order.status === "DELIVERED" || order.status === "Delivered";
                    const canCancel = canCancelOrder(order);

                    return (
                      <article
                        key={order.id}
                        className="neo-box-no-hover overflow-hidden bg-white"
                      >
                        {/* Card Top Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#f7fbf8] px-3.5 py-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="border border-black bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                              LUMINTRA
                            </span>
                            <span className="font-mono font-black text-black">Đơn #{order.id}</span>
                            <span className="font-mono text-text-muted">
                              · {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            <span className="hidden items-center gap-1 font-semibold text-text-muted sm:inline-flex">
                              {renderDeliveryStatusIcon(order)}
                              <span>{statusInfo.deliveryText}</span>
                            </span>
                            <span className="border-2 border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase leading-normal text-black">
                              {statusInfo.statusText}
                            </span>
                          </div>
                        </div>

                        {/* Card Body: Product Items */}
                        <Link
                          href={orderPath(order.id)}
                          className="block divide-y divide-black/15 px-3.5 transition-colors hover:bg-[#f3faf5]"
                        >
                          {order.items.slice(0, 2).map((item, idx) => (
                            <div
                              key={`${order.id}-${item.id}-${idx}`}
                              className="flex items-center justify-between gap-3 py-2.5"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {item.previewUrl ? (
                                  <img
                                    src={item.previewUrl}
                                    alt={item.name}
                                    className="h-12 w-12 shrink-0 border-2 border-black bg-gray-50 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-black bg-gray-100 text-gray-400">
                                    <Package size={18} />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="line-clamp-1 text-xs font-black uppercase text-black sm:text-sm">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] font-semibold text-text-muted">
                                    {getProductTypeLabel(item.productType)} · SL: ×{item.quantity}
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0 text-right">
                                <p className="font-mono text-xs font-black text-primary-ink tabular-nums sm:text-sm">
                                  {formatPrice(item.price)}
                                </p>
                              </div>
                            </div>
                          ))}
                          {order.items.length > 2 && (
                            <p className="py-1.5 text-[11px] font-bold text-text-muted">
                              + {order.items.length - 2} sản phẩm khác trong đơn
                            </p>
                          )}
                        </Link>

                        {/* Card Footer: Total + Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-black bg-white px-3.5 py-2.5">
                          <div className="min-w-0">
                            <p className="line-clamp-1 text-[11px] font-medium text-text-muted">{footerHint}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="mr-1 text-xs font-bold text-text-muted">
                              Tổng:{" "}
                              <strong className="font-mono text-sm font-black text-primary-ink tabular-nums">
                                {formatPrice(order.total)}
                              </strong>
                            </span>

                            {isDelivered && (
                              <button
                                type="button"
                                disabled={confirmingId === order.id}
                                onClick={() => {
                                  setConfirmError("");
                                  setConfirmTargetId(order.id);
                                }}
                                className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase disabled:opacity-60"
                              >
                                {confirmingId === order.id ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <CheckCircle size={12} />
                                )}
                                Đã nhận hàng
                              </button>
                            )}

                            {isPendingPayment && (
                              <Link
                                href={`${orderPath(order.id)}#sepay-payment`}
                                className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
                              >
                                Thanh toán
                              </Link>
                            )}

                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCancelError("");
                                  setCancelReason("");
                                  setCancelTargetOrder(order);
                                }}
                                className="border-2 border-black bg-[#fecaca] px-3 py-1.5 text-xs font-black uppercase text-black hover:bg-red-300"
                              >
                                Hủy đơn
                              </button>
                            )}

                            <Link
                              href={orderPath(order.id)}
                              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
                            >
                              <Eye size={12} /> Chi tiết
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <Pagination
                  variant="neo"
                  alwaysShow
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={changePage}
                  totalItems={filteredOrders.length}
                  pageSize={ordersPageSize}
                  itemLabel="đơn"
                  ariaLabel="Phân trang đơn hàng"
                  className="mt-auto shrink-0 py-2!"
                />
              </>
            )}
          </section>
        </div>
      </main>

      {cancelTargetOrder && (
        <CancelOrderDialog
          orderId={cancelTargetOrder.id}
          isPaid={
            cancelTargetOrder.status === "PROCESSING" ||
            cancelTargetOrder.status === "Preparing" ||
            cancelTargetOrder.status === "Confirmed"
          }
          reason={cancelReason}
          onReasonChange={setCancelReason}
          error={cancelError}
          busy={isCancelling}
          onClose={() => setCancelTargetOrder(null)}
          onConfirm={() => void handleConfirmCancelOrder()}
        />
      )}
      {confirmTargetId && (
        <ConfirmReceivedDialog
          orderId={confirmTargetId}
          error={confirmError}
          busy={confirmingId === confirmTargetId}
          onClose={() => setConfirmTargetId(null)}
          onConfirm={() => void handleConfirmOrder(confirmTargetId)}
        />
      )}
    </>
  );
}
