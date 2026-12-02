"use client";

import AhamoveTrackingEmbed, { resolveAhamoveTrackingUrl } from "@/components/common/AhamoveTrackingEmbed";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useGallery } from "@/features/character/context/GalleryContext";
import SePayOrderPaymentCard from "@/features/order/components/SePayOrderPaymentCard";
import { useOrder } from "@/features/order/context/OrderContext";
import { getOrderFulfillment, getOrderKind, isCharacterOnlyOrder, type OrderFulfillment } from "@/features/order/fulfillment";
import type { OrderKind, OrderStatus, PaymentStatus } from "@/features/order/types";
import { formatPrice } from "@/lib/currency";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  Crown,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  Phone,
  Sparkles,
  Store,
  Truck,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { CancelOrderDialog, ConfirmReceivedDialog } from "@/features/order/components/OrderActionDialogs";
import { ROUTES } from "@/config/routes";

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "CHỜ THANH TOÁN",
  PROCESSING: "CHỜ ĐÓNG HÀNG",
  PARTIALLY_FULFILLED: "ĐÃ CẤP NHÂN VẬT · CHỜ ĐÓNG HÀNG",
  SHIPPING: "ĐANG VẬN CHUYỂN",
  DELIVERED: "ĐÃ GIAO HÀNG",
  COMPLETED: "HOÀN THÀNH",
  DELIVERY_FAILED: "GIAO THẤT BẠI",
  REFUND: "CHỜ HOÀN TIỀN",
  REFUNDED: "ĐÃ HOÀN TIỀN",
  CANCELED: "ĐÃ HỦY",
  PendingPayment: "CHỜ THANH TOÁN",
  Preparing: "CHỜ ĐÓNG HÀNG",
  HandedOver: "ĐÃ CẤP NHÂN VẬT · CHỜ ĐÓNG HÀNG",
  Shipping: "ĐANG VẬN CHUYỂN",
  Delivered: "ĐÃ GIAO HÀNG",
  Completed: "HOÀN THÀNH",
  Cancelled: "ĐÃ HỦY",
  Pending: "CHỜ THANH TOÁN",
  Confirmed: "CHỜ ĐÓNG HÀNG",
};

const STATUS_TEXT_COLOR: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "text-amber-600",
  PROCESSING: "text-blue-600",
  PARTIALLY_FULFILLED: "text-purple-600",
  SHIPPING: "text-indigo-600",
  DELIVERED: "text-emerald-600",
  COMPLETED: "text-[#155e59]",
  DELIVERY_FAILED: "text-orange-600",
  REFUND: "text-amber-700",
  REFUNDED: "text-gray-600",
  CANCELED: "text-red-600",
  PendingPayment: "text-amber-600",
  Preparing: "text-blue-600",
  HandedOver: "text-purple-600",
  Shipping: "text-indigo-600",
  Delivered: "text-emerald-600",
  Completed: "text-[#155e59]",
  Cancelled: "text-red-600",
  Pending: "text-amber-600",
  Confirmed: "text-blue-600",
};

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  Pending: "Chưa thanh toán",
  Paid: "Đã thanh toán",
  Failed: "Thanh toán thất bại",
  Cancelled: "Đã hủy / Hoàn tiền",
};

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

function getOrderSteps(orderKind: OrderKind, fulfillment: OrderFulfillment) {
  if (orderKind === "DIGITAL") {
    const completionLabel =
      fulfillment.hasSubscription && fulfillment.hasCharacter
        ? "Đã cấp quyền lợi số & Hoàn thành"
        : fulfillment.hasSubscription
          ? "Đã kích hoạt gói hội viên & Hoàn thành"
          : "Đã cấp nhân vật & Hoàn thành";
    return [
      { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
      { key: "COMPLETED", label: completionLabel },
    ];
  }
  if (orderKind === "MIXED") {
    return [
      { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
      { key: "PARTIALLY_FULFILLED", label: "Đã cấp quyền lợi số & Chờ đóng hàng" },
      { key: "SHIPPING", label: "Đang vận chuyển" },
      { key: "DELIVERED", label: "Đã giao" },
      { key: "COMPLETED", label: "Đã hoàn thành" },
    ];
  }
  return [
    { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
    { key: "PROCESSING", label: "Chờ đóng hàng" },
    { key: "SHIPPING", label: "Đang vận chuyển" },
    { key: "DELIVERED", label: "Đã giao" },
    { key: "COMPLETED", label: "Đã hoàn thành" },
  ];
}

function getActiveStepIndex(status: OrderStatus, orderKind: OrderKind): number {
  if (orderKind === "DIGITAL") {
    if (status === "COMPLETED" || status === "Completed") return 1;
    return 0;
  }

  switch (status) {
    case "PENDING_PAYMENT":
    case "PendingPayment":
    case "Pending":
      return 0;
    case "PROCESSING":
    case "Preparing":
    case "Confirmed":
    case "PARTIALLY_FULFILLED":
    case "HandedOver":
      return 1;
    case "SHIPPING":
    case "Shipping":
      return 2;
    case "DELIVERED":
    case "Delivered":
      return 3;
    case "COMPLETED":
    case "Completed":
      return 4;
    default:
      return 0;
  }
}

function OrderStatusStepperContent({
  status,
  orderKind,
  fulfillment,
  failureReason,
  attemptCount,
  maxAttempts,
}: {
  status: OrderStatus;
  orderKind: OrderKind;
  fulfillment: OrderFulfillment;
  failureReason?: string;
  attemptCount?: number;
  maxAttempts?: number;
}) {
  const isTerminalNegative =
    status === "CANCELED" ||
    status === "Cancelled" ||
    status === "REFUND" ||
    status === "REFUNDED" ||
    status === "DELIVERY_FAILED";

  const steps = getOrderSteps(orderKind, fulfillment);
  const currentIdx = getActiveStepIndex(status, orderKind);
  const resolvedMaxAttempts = maxAttempts ?? 3;
  const resolvedAttempts = attemptCount ?? 0;
  const remainingRedeliveries = Math.max(0, resolvedMaxAttempts - resolvedAttempts);

  if (isTerminalNegative) {
    return (
      <div className="flex items-start gap-3 rounded-xs border-l-2 border-red-500 bg-red-50/70 px-4 py-3 text-xs text-red-900">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600" />
        <div className="space-y-1">
          <p className="font-semibold">
            {status === "REFUND"
              ? "Đơn hàng đang chờ hoàn tiền — Cửa hàng sẽ liên hệ với bạn để thực hiện chuyển khoản hoàn tiền."
              : status === "REFUNDED"
                ? "Đơn hàng đã được hoàn tiền thành công và thu hồi quyền lợi sản phẩm liên quan."
                : status === "DELIVERY_FAILED"
                  ? "Đơn hàng gặp sự cố khi giao hàng."
                  : "Đơn hàng này đã bị hủy."}
          </p>
          {failureReason && (
            <p className="text-red-800">
              <strong>Lý do:</strong> {failureReason}
            </p>
          )}
          {status === "DELIVERY_FAILED" && (
            <p className="text-red-700">
              {remainingRedeliveries > 0
                ? `Cửa hàng sẽ liên hệ với bạn để xác nhận thông tin và hỗ trợ giao lại (còn ${remainingRedeliveries} lần giao lại) hoặc hoàn tiền.`
                : "Đơn hàng đã vượt quá số lần giao lại tối đa (2 lần). Cửa hàng sẽ tiến hành hoàn tiền cho đơn hàng này."}
            </p>
          )}
          <p className="text-red-700">
            Nếu bạn cần hỗ trợ thêm hoặc muốn cập nhật SĐT/địa chỉ nhận hàng, hãy nhắn tin trực tiếp qua mục Chat ngay.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-1 no-scrollbar">
      <div className="flex min-w-[540px] items-start justify-between gap-2">
        {steps.map((step, idx) => {
          const isCompletedAll = status === "COMPLETED" || status === "Completed";
          const isDone = isCompletedAll ? idx <= currentIdx : idx < currentIdx;
          const isCurrent = !isCompletedAll && idx === currentIdx;

          return (
            <div key={step.key} className="flex flex-1 items-start">
              <div className="flex w-full flex-col items-center text-center">
                <div className="flex w-full items-center">
                  {idx > 0 ? (
                    <div
                      className={`h-0.5 flex-1 transition-colors ${
                        idx <= currentIdx ? "bg-[#155e59]" : "border-t border-dashed border-gray-300"
                      }`}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}

                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                      isDone
                        ? "border-[#155e59] bg-[#155e59] text-white"
                        : isCurrent
                          ? "border-[#155e59] bg-[#155e59]/10 text-[#155e59] ring-4 ring-[#155e59]/10"
                          : "border-gray-300 bg-white text-gray-400"
                    }`}
                  >
                    {isDone ? (
                      <Check size={15} strokeWidth={3} />
                    ) : isCurrent ? (
                      <Truck size={14} className="animate-pulse" />
                    ) : (
                      <Circle size={10} />
                    )}
                  </div>

                  {idx < steps.length - 1 ? (
                    <div
                      className={`h-0.5 flex-1 transition-colors ${
                        idx < currentIdx ? "bg-[#155e59]" : "border-t border-dashed border-gray-300"
                      }`}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}
                </div>

                <p
                  className={`mt-2.5 max-w-[130px] text-xs leading-snug ${
                    isDone
                      ? "font-semibold text-[#155e59]"
                      : isCurrent
                        ? "font-semibold text-gray-900"
                        : "font-normal text-gray-400"
                  }`}
                >
                  {step.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CustomerOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = use(params);
  const { isLoading: isAuthLoading } = useAuth();
  const { order, isLoading: isOrdersLoading, refreshOrder: refreshOrders, confirmOrderDelivery, cancelCustomerOrder } = useOrder(orderId);
  const { entitlements, activeSubscriptions } = useGallery();
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [confirmSuccess, setConfirmSuccess] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelSuccessMessage, setCancelSuccessMessage] = useState("");
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  if (!order && (isAuthLoading || isOrdersLoading)) {
    return (
      <>
        <Header />
        <main className="flex-1 bg-[#f5f5f5] py-5 text-text-main lg:py-6">
          <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
            <div className="shrink-0">
              <CustomerSidebar />
            </div>
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-[320px] flex-1 flex-col items-center justify-center rounded-xs border border-gray-100 bg-white p-12 text-center shadow-xs"
            >
              <Loader2 size={26} className="animate-spin text-[#155e59]" />
              <p className="mt-3 text-sm font-semibold text-gray-900">
                Đang tải chi tiết đơn hàng #{orderId}...
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Vui lòng chờ trong giây lát.
              </p>
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!order) {
    return (
      <>
        <Header />
        <main className="flex-1 bg-[#f5f5f5] py-5 text-text-main lg:py-6">
          <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
            <div className="shrink-0">
              <CustomerSidebar />
            </div>
            <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center rounded-xs border border-gray-100 bg-white p-10 text-center shadow-xs">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                <Package size={28} />
              </div>
              <p className="mt-3 text-base font-semibold text-gray-900">Không tìm thấy đơn hàng #{orderId}</p>
              <p className="mt-1 text-xs text-gray-500">
                Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn.
              </p>
              <Link
                href={ROUTES.profile.orders}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xs bg-[#155e59] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
              >
                <ArrowLeft size={14} /> Về lịch sử đơn hàng
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  const effectiveStatus: OrderStatus =
    isCharacterOnlyOrder(order) && order.paymentStatus === "Paid" ? "COMPLETED" : order.status;

  const isPendingPayment =
    (effectiveStatus === "PENDING_PAYMENT" || effectiveStatus === "PendingPayment" || effectiveStatus === "Pending") &&
    order.paymentStatus !== "Paid";

  const isDelivered = effectiveStatus === "DELIVERED" || effectiveStatus === "Delivered";

  const canCancel =
    (effectiveStatus === "PENDING_PAYMENT" ||
      effectiveStatus === "PROCESSING" ||
      effectiveStatus === "PendingPayment" ||
      effectiveStatus === "Pending" ||
      effectiveStatus === "Preparing" ||
      effectiveStatus === "Confirmed") &&
    !(isCharacterOnlyOrder(order) && order.paymentStatus === "Paid");

  const handleConfirmDelivery = async () => {
    setIsConfirming(true);
    setConfirmError("");
    try {
      await confirmOrderDelivery(order.id);
      setConfirmSuccess(true);
      setIsConfirmModalOpen(false);
    } catch (err) {
      setConfirmError(err instanceof Error ? err.message : "Xác nhận nhận hàng thất bại.");
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancelOrder = async () => {
    setIsCancelling(true);
    setCancelError("");
    try {
      const res = await cancelCustomerOrder(order.id, cancelReason);
      const nextStatus = String(res.status ?? "");
      setCancelSuccessMessage(
        nextStatus === "REFUND"
          ? "Đã hủy đơn hàng thành công! Đơn hàng đã chuyển sang trạng thái Chờ hoàn tiền — nhân viên sẽ liên hệ bạn để chuyển khoản hoàn tiền."
          : nextStatus === "REFUNDED"
            ? "Đã hủy đơn hàng thành công! Đơn hàng đã chuyển sang trạng thái Đã hoàn tiền."
            : "Đã hủy đơn hàng thành công! Tồn kho sản phẩm đã được hoàn lại.",
      );
      setIsCancelModalOpen(false);
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Hủy đơn hàng thất bại.");
    } finally {
      setIsCancelling(false);
    }
  };

  const orderKind = getOrderKind(order);
  const fulfillment = getOrderFulfillment(order);
  const grantedCharacterIds = new Set(
    entitlements.filter((item) => item.sourceReferenceId === order.id).map((item) => item.characterId),
  );
  const entitlementComplete =
    order.paymentStatus === "Paid" && fulfillment.characterIds.every((id) => grantedCharacterIds.has(id));
  const entitlementMessage =
    order.paymentStatus !== "Paid"
      ? "Nhân vật sẽ được tự động thêm vào Thư viện sau khi thanh toán thành công."
      : entitlementComplete
        ? "Nhân vật đã được cấp vào Thư viện nhân vật của bạn."
        : "Đã thanh toán. Hệ thống đang cấp nhân vật vào Thư viện của bạn.";

  return (
    <>
      <Header />
      <main className="flex-1 bg-[#f5f5f5] py-5 text-text-main lg:py-6">
        <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>

          <section className="min-w-0 flex-1 space-y-3.5">
            {/* Unified Shopee-Style Top Card: Nav + Status + Stepper + Contextual Actions */}
            <div className="overflow-hidden rounded-xs border border-gray-100 bg-white shadow-xs">
              {/* Row 1: Top Nav & Order Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-3.5">
                <Link
                  href={ROUTES.profile.orders}
                  className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-[#155e59]"
                >
                  <ArrowLeft size={15} /> Trở lại
                </Link>

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-medium text-gray-700">Đơn hàng #{order.id}</span>
                  <span className="hidden text-gray-400 sm:inline">
                    · Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}
                  </span>
                  <span className="hidden h-3.5 w-px bg-gray-200 sm:inline-block" aria-hidden="true" />
                  <span className={`font-semibold uppercase tracking-wide ${STATUS_TEXT_COLOR[effectiveStatus]}`}>
                    {STATUS_LABEL[effectiveStatus]}
                  </span>
                </div>
              </div>

              {/* Row 2: Order Status Stepper */}
              <div className="px-5 py-5">
                <OrderStatusStepperContent
                  status={effectiveStatus}
                  orderKind={orderKind}
                  fulfillment={fulfillment}
                  failureReason={order.delivery?.failureReason}
                  attemptCount={order.delivery?.attemptCount}
                  maxAttempts={order.delivery?.maxAttempts}
                />
              </div>

              {/* Row 3: Contextual Action Bar */}
              {(isDelivered || canCancel) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-[#fafdfb] px-5 py-3.5">
                  <p className="text-xs text-gray-500">
                    {isDelivered
                      ? "Vui lòng bấm \"Đã nhận hàng\" nếu bạn đã kiểm tra và hài lòng với sản phẩm."
                      : "Bạn có thể hủy đơn hàng trước khi đơn được bàn giao cho đơn vị vận chuyển."}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isDelivered && (
                      <button
                        type="button"
                        disabled={isConfirming}
                        onClick={() => {
                          setConfirmError("");
                          setIsConfirmModalOpen(true);
                        }}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48] disabled:opacity-60"
                      >
                        {isConfirming ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <CheckCircle size={13} />
                        )}
                        Xác nhận đã nhận hàng
                      </button>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelError("");
                          setCancelReason("");
                          setIsCancelModalOpen(true);
                        }}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xs border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:border-red-300 hover:bg-red-50/50 hover:text-red-600"
                      >
                        <X size={13} /> Hủy đơn
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notification Banners */}
            {cancelSuccessMessage && (
              <div className="flex items-center gap-2.5 rounded-xs border border-gray-200 bg-white px-4 py-3 text-xs font-medium text-gray-900 shadow-xs">
                <CheckCircle2 size={16} className="shrink-0 text-gray-700" />
                <p>{cancelSuccessMessage}</p>
              </div>
            )}

            {confirmSuccess && (
              <div className="flex items-center gap-2.5 rounded-xs border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-900 shadow-xs">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                <p>Xác nhận đã nhận hàng thành công! Đơn hàng đã được hoàn tất.</p>
              </div>
            )}

            {/* SePay Payment Section if still pending payment */}
            {isPendingPayment && (
              <SePayOrderPaymentCard
                orderId={order.id}
                initialPaymentCode={order.paymentCode}
                redirectOnSuccess
                onPaymentSuccess={() => {
                  void refreshOrders();
                }}
              />
            )}

            {/* 2-Column Main Detail Grid */}
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
              {/* Left Column (7/12): Products & Payment Summary */}
              <div className="space-y-3.5 lg:col-span-7">
                <section className="overflow-hidden rounded-xs border border-gray-100 bg-white shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Store size={15} className="shrink-0 text-gray-600" />
                      <span className="rounded-xs bg-[#155e59] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
                        LUMINTRA
                      </span>
                      <span className="text-xs text-gray-500">
                        Sản phẩm đã đặt ({order.items.length})
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100 px-5">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${item.id}-${idx}`}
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
                            {formatPrice(item.price * item.quantity)}
                          </p>
                          {item.quantity > 1 && (
                            <p className="mt-0.5 text-[11px] text-gray-400 tabular-nums">
                              {formatPrice(item.price)} / sp
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Integrated Shopee-Style Pricing & Payment Footer */}
                  <div className="divide-y divide-gray-100 border-t border-gray-100 bg-[#fafdfb] px-5 text-xs">
                    <div className="flex items-center justify-between py-2.5 text-gray-600">
                      <span>Tạm tính</span>
                      <span className="font-medium text-gray-900 tabular-nums">
                        {formatPrice(order.subtotal)}
                      </span>
                    </div>

                    {(fulfillment.requiresDelivery || order.shipping > 0) && (
                      <div className="flex items-center justify-between py-2.5 text-gray-600">
                        <span>Phí vận chuyển</span>
                        <span className="font-medium text-gray-900 tabular-nums">
                          {order.shipping === 0 ? "Miễn phí" : formatPrice(order.shipping)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-baseline justify-between py-3">
                      <span className="text-xs font-medium text-gray-700">Thành tiền</span>
                      <span className="text-lg font-semibold text-[#155e59] tabular-nums sm:text-xl">
                        {formatPrice(order.total)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-gray-600">
                        <CreditCard size={13} className="text-[#155e59]" />
                        Phương thức thanh toán ({order.paymentMethod})
                      </span>
                      <span
                        className={`font-semibold ${
                          order.paymentStatus === "Paid"
                            ? "text-[#155e59]"
                            : order.paymentStatus === "Cancelled"
                              ? "text-red-600"
                              : "text-amber-600"
                        }`}
                      >
                        {PAYMENT_LABEL[order.paymentStatus]}
                      </span>
                    </div>

                    {order.bankReferenceCode && (
                      <div className="flex items-center justify-between gap-2 py-2.5">
                        <span className="text-gray-500">Mã giao dịch</span>
                        <span className="font-mono text-gray-700">{order.bankReferenceCode}</span>
                      </div>
                    )}

                    {order.paidAt && (
                      <div className="flex items-center justify-between gap-2 py-2.5">
                        <span className="text-gray-500">Xác nhận lúc</span>
                        <span className="font-medium text-emerald-700">
                          {new Date(order.paidAt).toLocaleString("vi-VN")}
                        </span>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Right Column (5/12): Delivery Address, Carrier Info & Digital Entitlements */}
              <div className="space-y-3.5 lg:col-span-5">
                {fulfillment.requiresDelivery && (
                  <section className="overflow-hidden rounded-xs border border-gray-100 bg-white shadow-xs">
                    <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-3">
                      <MapPin size={15} className="text-[#155e59]" />
                      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-800">
                        Địa chỉ & Vận chuyển
                      </h2>
                    </div>

                    <div className="px-5 py-4">
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-start gap-2.5">
                          <User size={14} className="mt-0.5 shrink-0 text-gray-400" />
                          <p className="text-sm font-medium text-gray-900">{order.address.fullName}</p>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Phone size={14} className="mt-0.5 shrink-0 text-gray-400" />
                          <p className="text-gray-600">{order.address.phoneNumber || "—"}</p>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <MapPin size={14} className="mt-0.5 shrink-0 text-gray-400" />
                          <p className="leading-relaxed text-gray-600">{order.address.fullAddress}</p>
                        </div>
                      </div>

                      {order.delivery && (
                        <div className="mt-3.5 space-y-2 border-t border-gray-100 pt-3.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Đơn vị vận chuyển</span>
                            <span className="font-medium text-gray-900">{order.delivery.provider}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Mã vận đơn</span>
                            <span className="font-mono font-medium text-[#155e59]">
                              {order.delivery.orderId}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Trạng thái vận chuyển</span>
                            <span className="font-medium text-gray-800">
                              {order.delivery.rawStatus || order.delivery.status}
                            </span>
                          </div>
                          {order.delivery.trackingUrl && (() => {
                            const tracking = resolveAhamoveTrackingUrl(order.delivery.trackingUrl);
                            if (!tracking) return null;
                            return (
                              <div className="flex flex-wrap gap-2 pt-2">
                                {tracking.canEmbed && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      document
                                        .getElementById("ahamove-tracking-map")
                                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                                    }}
                                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
                                  >
                                    <MapPin size={13} /> Xem bản đồ trực tiếp
                                  </button>
                                )}
                                <a
                                  href={tracking.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xs border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                                >
                                  <ExternalLink size={13} /> Mở AhaMove
                                </a>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {fulfillment.requiresSubscriptionActivation && (
                  <section className="overflow-hidden rounded-xs border border-gray-100 bg-white shadow-xs">
                    <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-3">
                      <Crown size={15} className="text-[#155e59]" />
                      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-800">
                        Gói hội viên kỹ thuật số
                      </h2>
                    </div>

                    <div className="px-5 py-4">
                      <div
                        className={`flex items-start gap-2.5 rounded-xs border px-3.5 py-3 text-xs font-medium ${
                          order.paymentStatus === "Paid"
                            ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-900"
                            : "border-amber-200/80 bg-amber-50/70 text-amber-900"
                        }`}
                      >
                        {order.paymentStatus === "Paid" ? (
                          <CheckCircle size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                        ) : (
                          <Clock size={15} className="mt-0.5 shrink-0 text-amber-600" />
                        )}
                        <p className="leading-relaxed">
                          {order.paymentStatus !== "Paid"
                            ? "Gói hội viên sẽ được tự động kích hoạt cho tài khoản của bạn sau khi thanh toán thành công."
                            : activeSubscriptions.length > 0
                              ? "Gói hội viên đã được kích hoạt cho tài khoản của bạn."
                              : "Đơn hàng gói hội viên đã thanh toán thành công."}
                        </p>
                      </div>
                      {order.paymentStatus === "Paid" && (
                        <Link
                          href={ROUTES.profile.subscriptions}
                          className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
                        >
                          Xem gói hội viên
                        </Link>
                      )}
                    </div>
                  </section>
                )}

                {fulfillment.requiresCharacterEntitlement && (
                  <section className="overflow-hidden rounded-xs border border-gray-100 bg-white shadow-xs">
                    <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-3">
                      <Sparkles size={15} className="text-[#155e59]" />
                      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-800">
                        Character kỹ thuật số
                      </h2>
                    </div>

                    <div className="px-5 py-4">
                      <div
                        className={`flex items-start gap-2.5 rounded-xs border px-3.5 py-3 text-xs font-medium ${
                          entitlementComplete
                            ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-900"
                            : "border-amber-200/80 bg-amber-50/70 text-amber-900"
                        }`}
                      >
                        {entitlementComplete ? (
                          <CheckCircle size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                        ) : (
                          <Clock size={15} className="mt-0.5 shrink-0 text-amber-600" />
                        )}
                        <p className="leading-relaxed">{entitlementMessage}</p>
                      </div>
                      {entitlementComplete && (
                        <Link
                          href={ROUTES.profile.gallery}
                          className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xs bg-[#155e59] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#114c48]"
                        >
                          Mở Thư viện nhân vật
                        </Link>
                      )}
                    </div>
                  </section>
                )}
              </div>
            </div>

            {order.delivery?.trackingUrl && (
              <AhamoveTrackingEmbed
                trackingUrl={order.delivery.trackingUrl}
                trackingNumber={order.delivery.orderId}
                variant="customer"
              />
            )}
          </section>
        </div>
      </main>

      {isConfirmModalOpen && (
        <ConfirmReceivedDialog
          orderId={order.id}
          error={confirmError}
          busy={isConfirming}
          onClose={() => setIsConfirmModalOpen(false)}
          onConfirm={() => void handleConfirmDelivery()}
        />
      )}

      {isCancelModalOpen && (
        <CancelOrderDialog
          orderId={order.id}
          isPaid={effectiveStatus === "PROCESSING" || effectiveStatus === "Preparing" || effectiveStatus === "Confirmed"}
          reason={cancelReason}
          onReasonChange={setCancelReason}
          error={cancelError}
          busy={isCancelling}
          onClose={() => setIsCancelModalOpen(false)}
          onConfirm={() => void handleCancelOrder()}
        />
      )}
    </>
  );
}
