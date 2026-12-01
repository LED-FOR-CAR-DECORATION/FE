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
import { scrollToTop, usePageParam } from "@/hooks/usePageParam";
import { CancelOrderDialog, ConfirmReceivedDialog } from "@/features/order/components/OrderActionDialogs";
import { ROUTES, orderPath } from "@/config/routes";

const ORDERS_PER_PAGE = 10;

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
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagedOrders = useMemo(
    () => filteredOrders.slice((currentPage - 1) * ORDERS_PER_PAGE, currentPage * ORDERS_PER_PAGE),
    [filteredOrders, currentPage],
  );
  useEffect(() => {
    if (!isLoading && page > totalPages) {
      setPage(totalPages);
    }
  }, [isLoading, page, totalPages, setPage]);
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
      <main className="flex-1 bg-[#f5f5f5] py-5 text-text-main lg:py-6">
        <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>

          {/* Right Main Purchase Section */}
          <section className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 px-0.5">
              <div className="min-w-0">
                <h1 className="text-lg font-bold tracking-tight text-gray-900 sm:text-xl">
                  Lịch sử đơn mua ({orders.length})
                </h1>
                <p className="mt-0.5 text-xs text-gray-500">
                  Theo dõi trạng thái thanh toán, vận chuyển và lịch sử đơn hàng của bạn.
                </p>
              </div>
            </div>

            {/* Shopee-style Filter Tabs + Search Bar */}
            <div className="flex shrink-0 flex-col gap-3">
              <div className="flex overflow-x-auto rounded-xs border-b border-gray-200 bg-white shadow-xs">
                {SHOPEE_TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  const count = tabCounts[tab.key];
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`relative flex-1 shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-3 text-center text-sm transition-colors ${
                        isActive
                          ? "border-b-2 border-[#155e59] font-semibold text-[#155e59]"
                          : "font-normal text-gray-700 hover:text-[#155e59]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {count > 0 && (
                        <span
                          className={`text-xs ${
                            isActive ? "font-semibold text-[#155e59]" : "text-gray-400"
                          }`}
                        >
                          {` (${count})`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 rounded-xs bg-[#eaeaea] px-3.5 py-2.5 transition-colors focus-within:bg-white focus-within:ring-1 focus-within:ring-[#155e59]/40">
                <Search size={16} className="shrink-0 text-gray-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm theo mã đơn hàng hoặc tên sản phẩm..."
                  className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-0.5 text-gray-400 hover:text-gray-700"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Orders List */}
            {isLoading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xs border border-gray-100 bg-white py-12 text-gray-500 shadow-xs">
                <Loader2 size={26} className="animate-spin text-[#155e59]" />
                <p className="mt-2.5 text-xs font-medium text-gray-600">Đang tải đơn hàng của bạn...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xs border border-gray-100 bg-white p-8 text-center shadow-xs">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                  <Package size={28} />
                </div>
                <p className="mt-3 text-sm font-semibold text-gray-900">Chưa có đơn hàng</p>
                <p className="mt-1 text-xs text-gray-500">
                  {searchQuery
                    ? "Không tìm thấy đơn hàng khớp với từ khóa của bạn."
                    : "Chưa có đơn hàng nào trong mục này."}
                </p>
                <Link
<<<<<<< HEAD
                  href="/products"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xs bg-[#155e59] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
=======
                  href={ROUTES.products}
                  className="btn-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black uppercase"
>>>>>>> c2cdf4263cd5f13165f217c01fb3073f51138680
                >
                  <Store size={14} /> Khám phá cửa hàng
                </Link>
              </div>
            ) : (
              <>
                <div ref={listTopRef} className="space-y-3.5">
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
                        className="overflow-hidden rounded-xs border border-gray-100 bg-white shadow-xs"
                      >
                        {/* Card Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Store size={15} className="shrink-0 text-gray-600" />
                            <span className="rounded-xs bg-[#155e59] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
                              LUMINTRA
                            </span>
                            <span className="text-xs text-gray-500">
                              Đơn #{order.id} · {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 text-xs">
                            <span
                              className={`hidden items-center gap-1.5 sm:inline-flex ${
                                statusInfo.isSuccessDelivery ? "text-[#26aa99]" : "text-gray-500"
                              }`}
                            >
                              {renderDeliveryStatusIcon(order)}
                              <span>{statusInfo.deliveryText}</span>
                            </span>
                            <span className="hidden h-3.5 w-px bg-gray-200 sm:inline-block" aria-hidden="true" />
                            <span className={`text-xs font-semibold uppercase tracking-wide ${statusInfo.statusColor}`}>
                              {statusInfo.statusText}
                            </span>
                          </div>
                        </div>

                        {/* Card Body: Product Items */}
                        <Link
<<<<<<< HEAD
                          href={`/profile/orders/${order.id}`}
                          className="block divide-y divide-gray-100 px-5 transition-colors hover:bg-gray-50/50"
=======
                          href={orderPath(order.id)}
                          className="block divide-y divide-black/15 px-3.5 transition-colors hover:bg-[#f3faf5]"
>>>>>>> c2cdf4263cd5f13165f217c01fb3073f51138680
                        >
                          {order.items.map((item, idx) => (
                            <div
                              key={`${order.id}-${item.id}-${idx}`}
                              className="flex items-center justify-between gap-4 py-3.5"
                            >
                              <div className="flex min-w-0 items-center gap-3.5">
                                {item.previewUrl ? (
                                  <img
                                    src={item.previewUrl}
                                    alt={item.name}
                                    className="h-20 w-20 shrink-0 rounded-xs border border-gray-100 bg-gray-50 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xs border border-gray-100 bg-gray-50 text-gray-400">
                                    <Package size={22} />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="line-clamp-2 text-sm font-medium text-gray-900">
                                    {item.name}
                                  </p>
                                  <p className="mt-1 text-xs text-gray-500">
                                    Phân loại hàng: {getProductTypeLabel(item.productType)}
                                  </p>
                                  <p className="mt-0.5 text-xs text-gray-700">x{item.quantity}</p>
                                </div>
                              </div>

                              <div className="shrink-0 text-right">
                                <p className="text-sm font-medium text-[#155e59] tabular-nums">
                                  {formatPrice(item.price)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </Link>

                        {/* Card Footer: Total + Hint & Actions */}
                        <div className="space-y-3 border-t border-gray-100 bg-[#fafdfb] px-5 py-4">
                          <div className="flex items-baseline justify-end gap-2">
                            <span className="text-xs text-gray-600">Thành tiền:</span>
                            <span className="text-lg font-semibold text-[#155e59] tabular-nums sm:text-xl">
                              {formatPrice(order.total)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="max-w-md text-xs text-gray-500">{footerHint}</p>

<<<<<<< HEAD
                            <div className="flex flex-wrap items-center gap-2.5">
                              {isDelivered ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={confirmingId === order.id}
                                    onClick={() => {
                                      setConfirmError("");
                                      setConfirmTargetId(order.id);
                                    }}
                                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48] disabled:opacity-60"
                                  >
                                    {confirmingId === order.id ? (
                                      <Loader2 size={13} className="animate-spin" />
                                    ) : (
                                      <CheckCircle size={13} />
                                    )}
                                    Đã nhận hàng
                                  </button>
                                  <Link
                                    href={`/profile/orders/${order.id}`}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xs border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                                  >
                                    Xem chi tiết
                                  </Link>
                                </>
                              ) : isPendingPayment ? (
                                <>
                                  <Link
                                    href={`/profile/orders/${order.id}#sepay-payment`}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
                                  >
                                    Thanh toán ngay
                                  </Link>
                                  {canCancel && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCancelError("");
                                        setCancelReason("");
                                        setCancelTargetOrder(order);
                                      }}
                                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xs border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:border-red-300 hover:bg-red-50/50 hover:text-red-600"
                                    >
                                      Hủy đơn
                                    </button>
                                  )}
                                  <Link
                                    href={`/profile/orders/${order.id}`}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xs border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                                  >
                                    Xem chi tiết
                                  </Link>
                                </>
                              ) : (
                                <>
                                  <Link
                                    href={`/profile/orders/${order.id}`}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
                                  >
                                    Xem chi tiết
                                  </Link>
                                  {canCancel && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCancelError("");
                                        setCancelReason("");
                                        setCancelTargetOrder(order);
                                      }}
                                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xs border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:border-red-300 hover:bg-red-50/50 hover:text-red-600"
                                    >
                                      Hủy đơn
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
=======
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
>>>>>>> c2cdf4263cd5f13165f217c01fb3073f51138680
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <Pagination
                  variant="soft"
                  alwaysShow
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={changePage}
                  totalItems={filteredOrders.length}
                  pageSize={ORDERS_PER_PAGE}
                  itemLabel="đơn"
                  ariaLabel="Phân trang đơn hàng"
                  className="mt-1 py-2.5!"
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
