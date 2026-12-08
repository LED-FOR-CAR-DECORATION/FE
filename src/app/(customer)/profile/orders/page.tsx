"use client";

import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import { useOrders } from "@/features/order/context/OrderContext";
import type { MockOrder, OrderStatus } from "@/features/order/types";
import { getOrderFulfillment, isCharacterOnlyOrder } from "@/features/order/fulfillment";
import { formatPrice } from "@/lib/currency";
import {
  CheckCircle,
  ClipboardList,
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
  badgeClass: string;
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
      badgeClass: "bg-primary text-black border-black",
      isSuccessDelivery: true,
    };
  }

  const map: Record<
    OrderStatus,
    { deliveryText: string; statusText: string; badgeClass: string; isSuccessDelivery?: boolean }
  > = {
    PENDING_PAYMENT: {
      deliveryText: "Chờ khách hàng thanh toán",
      statusText: "CHỜ THANH TOÁN",
      badgeClass: "bg-[#fef08a] text-black border-black",
    },
    PROCESSING: {
      deliveryText: "Người bán đang chuẩn bị hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      badgeClass: "bg-[#e0f2fe] text-black border-black",
    },
    PARTIALLY_FULFILLED: {
      deliveryText: "Đã cấp nhân vật · Chờ đóng gói hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      badgeClass: "bg-[#e0f2fe] text-black border-black",
    },
    SHIPPING: {
      deliveryText: "Đơn hàng đang trên đường giao đến bạn",
      statusText: "ĐANG VẬN CHUYỂN",
      badgeClass: "bg-[#e9d5ff] text-black border-black",
    },
    DELIVERED: {
      deliveryText: "Giao hàng thành công",
      statusText: "ĐÃ GIAO HÀNG",
      badgeClass: "bg-emerald-200 text-black border-black",
      isSuccessDelivery: true,
    },
    COMPLETED: {
      deliveryText: "Giao hàng thành công",
      statusText: "HOÀN THÀNH",
      badgeClass: "bg-primary text-black border-black",
      isSuccessDelivery: true,
    },
    DELIVERY_FAILED: {
      deliveryText: "Giao hàng không thành công",
      statusText: "GIAO THẤT BẠI",
      badgeClass: "bg-[#fed7aa] text-black border-black",
    },
    REFUND: {
      deliveryText: "Đơn hàng đang chờ cửa hàng chuyển khoản hoàn tiền",
      statusText: "CHỜ HOÀN TIỀN",
      badgeClass: "bg-[#fef08a] text-black border-black",
    },
    REFUNDED: {
      deliveryText: "Đơn hàng đã được hoàn tiền",
      statusText: "ĐÃ HOÀN TIỀN",
      badgeClass: "bg-gray-200 text-black border-black",
    },
    CANCELED: {
      deliveryText: "Đơn hàng đã bị hủy",
      statusText: "ĐÃ HỦY",
      badgeClass: "bg-[#fecaca] text-black border-black",
    },
    PendingPayment: {
      deliveryText: "Chờ khách hàng thanh toán",
      statusText: "CHỜ THANH TOÁN",
      badgeClass: "bg-[#fef08a] text-black border-black",
    },
    Pending: {
      deliveryText: "Chờ khách hàng thanh toán",
      statusText: "CHỜ THANH TOÁN",
      badgeClass: "bg-[#fef08a] text-black border-black",
    },
    Preparing: {
      deliveryText: "Người bán đang chuẩn bị hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      badgeClass: "bg-[#e0f2fe] text-black border-black",
    },
    Confirmed: {
      deliveryText: "Người bán đang chuẩn bị hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      badgeClass: "bg-[#e0f2fe] text-black border-black",
    },
    HandedOver: {
      deliveryText: "Đã cấp nhân vật · Chờ đóng gói hàng",
      statusText: "CHỜ ĐÓNG HÀNG",
      badgeClass: "bg-[#e0f2fe] text-black border-black",
    },
    Shipping: {
      deliveryText: "Đơn hàng đang trên đường giao đến bạn",
      statusText: "ĐANG VẬN CHUYỂN",
      badgeClass: "bg-[#e9d5ff] text-black border-black",
    },
    Delivered: {
      deliveryText: "Giao hàng thành công",
      statusText: "ĐÃ GIAO HÀNG",
      badgeClass: "bg-emerald-200 text-black border-black",
      isSuccessDelivery: true,
    },
    Completed: {
      deliveryText: "Giao hàng thành công",
      statusText: "HOÀN THÀNH",
      badgeClass: "bg-primary text-black border-black",
      isSuccessDelivery: true,
    },
    Cancelled: {
      deliveryText: "Đơn hàng đã bị hủy",
      statusText: "ĐÃ HỦY",
      badgeClass: "bg-[#fecaca] text-black border-black",
    },
  };

  const info = map[order.status] ?? {
    deliveryText: "Đang cập nhật",
    statusText: String(order.status),
    badgeClass: "bg-gray-100 text-black border-black",
  };

  return {
    deliveryText: info.deliveryText,
    statusText: info.statusText,
    badgeClass: info.badgeClass,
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
      <main className="flex-1 bg-background py-5 text-text-main lg:py-4">
        <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>

          {/* Right Main Purchase Section */}
          <section className="flex min-w-0 flex-1 flex-col gap-3.5">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <ClipboardList size={24} className="shrink-0 text-primary-ink" />
                <div className="min-w-0">
                  <h1 className="text-xl font-black uppercase tracking-tight text-black sm:text-2xl">
                    Lịch sử đơn mua ({orders.length})
                  </h1>
                  <p className="text-xs font-semibold text-text-muted">
                    Theo dõi trạng thái thanh toán, vận chuyển và lịch sử đơn hàng của bạn.
                  </p>
                </div>
              </div>
              <Link
                href={ROUTES.products}
                className="btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 px-3.5! py-0! text-xs font-black uppercase"
              >
                <Store size={14} />
                Mua sắm thêm
              </Link>
            </div>

            {/* Neo-Brutalist Filter Tabs + Search Bar */}
            <div className="neo-box-no-hover flex shrink-0 flex-col gap-2.5 bg-white p-3">
              <div
                role="tablist"
                aria-label="Lọc đơn mua theo trạng thái"
                className="flex flex-wrap gap-1.5"
              >
                {SHOPEE_TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  const count = tabCounts[tab.key];
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 text-[11px] uppercase transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                        isActive
                          ? "bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                          : "bg-white font-bold text-black hover:bg-gray-50"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {count > 0 && (
                        <span
                          className={`border border-black px-1.5 py-0 text-[10px] font-black tabular-nums ${
                            isActive ? "bg-white text-black" : "bg-gray-100 text-black"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 border-2 border-black bg-gray-50 px-3 py-2 transition-colors focus-within:bg-white focus-within:shadow-[2px_2px_0_0_#000]">
                <Search size={15} className="shrink-0 text-primary-ink" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm theo mã đơn hàng hoặc tên sản phẩm..."
                  className="w-full bg-transparent text-xs font-semibold text-black placeholder:text-text-muted focus:outline-none sm:text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="cursor-pointer border border-black bg-white p-0.5 text-black transition-colors hover:bg-gray-100"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Orders List */}
            {isLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="neo-box-no-hover flex min-h-[320px] flex-col items-center justify-center bg-white py-12 text-text-muted"
              >
                <Loader2 size={28} className="animate-spin text-primary-ink" />
                <p className="mt-3 text-xs font-black uppercase tracking-wider text-black">
                  Đang tải đơn hàng của bạn...
                </p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="neo-box-no-hover flex min-h-[320px] flex-col items-center justify-center bg-white p-10 text-center">
                <div className="flex h-16 w-16 items-center justify-center border-2 border-black bg-primary/20 text-primary-ink shadow-[3px_3px_0_0_#000]">
                  <Package size={28} />
                </div>
                <p className="mt-4 text-base font-black uppercase text-black">Chưa có đơn hàng</p>
                <p className="mt-1 text-xs font-semibold text-text-muted">
                  {searchQuery
                    ? "Không tìm thấy đơn hàng khớp với từ khóa của bạn."
                    : "Chưa có đơn hàng nào trong mục này."}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {(activeTab !== "ALL" || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("ALL");
                        setSearchQuery("");
                      }}
                      className="btn-secondary inline-flex items-center gap-1.5 text-xs font-black uppercase"
                    >
                      Xem tất cả đơn
                    </button>
                  )}
                  <Link
                    href={ROUTES.products}
                    className="btn-primary inline-flex items-center gap-1.5 text-xs font-black uppercase"
                  >
                    <Store size={14} /> Khám phá cửa hàng
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div ref={listTopRef} className="space-y-4">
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
                        {/* Card Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                              <Store size={11} className="shrink-0" />
                              LUMINTRA
                            </span>
                            <span className="text-xs font-black text-black">
                              Đơn #{order.id}
                            </span>
                            <span className="text-xs font-semibold text-text-muted">
                              · {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={`hidden items-center gap-1.5 font-semibold sm:inline-flex ${
                                statusInfo.isSuccessDelivery ? "text-primary-ink" : "text-text-muted"
                              }`}
                            >
                              {renderDeliveryStatusIcon(order)}
                              <span>{statusInfo.deliveryText}</span>
                            </span>
                            <span
                              className={`border-2 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-[1px_1px_0_0_#000] ${statusInfo.badgeClass}`}
                            >
                              {statusInfo.statusText}
                            </span>
                          </div>
                        </div>

                        {/* Card Body: Product Items */}
                        <Link
                          href={orderPath(order.id)}
                          className="block divide-y-2 divide-dashed divide-gray-200 px-4 transition-colors hover:bg-primary/5 sm:px-5"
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
                                    className="h-20 w-20 shrink-0 border-2 border-black bg-gray-50 object-contain p-1"
                                  />
                                ) : (
                                  <div className="flex h-20 w-20 shrink-0 items-center justify-center border-2 border-black bg-gray-50 text-primary-ink/60">
                                    <Package size={24} />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="line-clamp-2 text-sm font-black text-black">
                                    {item.name}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                    <span className="border border-black/40 bg-gray-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                                      {getProductTypeLabel(item.productType)}
                                    </span>
                                    <span className="border border-black bg-white px-1.5 py-0.5 text-[10px] font-black text-black tabular-nums">
                                      ×{item.quantity}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="shrink-0 text-right">
                                <p className="text-sm font-black text-primary-ink tabular-nums">
                                  {formatPrice(item.price)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </Link>

                        {/* Card Footer: Total + Hint & Actions */}
                        <div className="space-y-3 border-t-2 border-black bg-[#f7fbf8] px-4 py-3.5 sm:px-5">
                          <div className="flex items-baseline justify-end gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                              Thành tiền:
                            </span>
                            <span className="text-lg font-black text-primary-ink tabular-nums sm:text-xl">
                              {formatPrice(order.total)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-black/15 pt-3">
                            <p className="max-w-md text-xs font-semibold text-text-muted">{footerHint}</p>

                            <div className="flex flex-wrap items-center gap-2">
                              {isDelivered ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={confirmingId === order.id}
                                    onClick={() => {
                                      setConfirmError("");
                                      setConfirmTargetId(order.id);
                                    }}
                                    className="btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase"
                                  >
                                    {confirmingId === order.id ? (
                                      <Loader2 size={13} className="animate-spin" />
                                    ) : (
                                      <CheckCircle size={13} />
                                    )}
                                    Đã nhận hàng
                                  </button>
                                  <Link
                                    href={orderPath(order.id)}
                                    className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase"
                                  >
                                    Xem chi tiết
                                  </Link>
                                </>
                              ) : isPendingPayment ? (
                                <>
                                  <Link
                                    href={`${orderPath(order.id)}#sepay-payment`}
                                    className="btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase"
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
                                      className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase hover:border-red-600 hover:bg-red-50 hover:text-red-700"
                                    >
                                      Hủy đơn
                                    </button>
                                  )}
                                  <Link
                                    href={orderPath(order.id)}
                                    className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase"
                                  >
                                    Xem chi tiết
                                  </Link>
                                </>
                              ) : (
                                <>
                                  <Link
                                    href={orderPath(order.id)}
                                    className="btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase"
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
                                      className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase hover:border-red-600 hover:bg-red-50 hover:text-red-700"
                                    >
                                      Hủy đơn
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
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
                  pageSize={ORDERS_PER_PAGE}
                  itemLabel="đơn"
                  ariaLabel="Phân trang đơn hàng"
                  className="mt-1"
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
