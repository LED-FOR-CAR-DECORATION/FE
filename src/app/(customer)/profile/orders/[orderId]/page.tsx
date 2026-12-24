"use client";

import AhamoveTrackingEmbed, { resolveAhamoveTrackingUrl } from "@/components/common/AhamoveTrackingEmbed";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useGallery } from "@/features/character/context/GalleryContext";
import OrderItemReview from "@/features/order/components/OrderItemReview";
import SePayOrderPaymentCard from "@/features/order/components/SePayOrderPaymentCard";
import { useOrder } from "@/features/order/context/OrderContext";
import { formatDeliveryFailureReason, formatDeliveryStatusLabel } from "@/features/order/deliveryLocalization";
import { getOrderFulfillment, getOrderKind, isCharacterOnlyOrder, type OrderFulfillment } from "@/features/order/fulfillment";
import { getReviewableItemIndexes } from "@/features/order/reviews";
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
  Store,
  Truck,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { CancelOrderDialog, ConfirmReceivedDialog } from "@/features/order/components/OrderActionDialogs";
import { ROUTES } from "@/config/routes";
import { storeImageUrl } from "@/lib/characterImage";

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

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-[#fef08a] text-black border-black",
  PROCESSING: "bg-[#e0f2fe] text-black border-black",
  PARTIALLY_FULFILLED: "bg-[#e9d5ff] text-black border-black",
  SHIPPING: "bg-[#e9d5ff] text-black border-black",
  DELIVERED: "bg-emerald-200 text-black border-black",
  COMPLETED: "bg-primary text-black border-black",
  DELIVERY_FAILED: "bg-[#fed7aa] text-black border-black",
  REFUND: "bg-[#fef08a] text-black border-black",
  REFUNDED: "bg-gray-200 text-black border-black",
  CANCELED: "bg-[#fecaca] text-black border-black",
  PendingPayment: "bg-[#fef08a] text-black border-black",
  Preparing: "bg-[#e0f2fe] text-black border-black",
  HandedOver: "bg-[#e9d5ff] text-black border-black",
  Shipping: "bg-[#e9d5ff] text-black border-black",
  Delivered: "bg-emerald-200 text-black border-black",
  Completed: "bg-primary text-black border-black",
  Cancelled: "bg-[#fecaca] text-black border-black",
  Pending: "bg-[#fef08a] text-black border-black",
  Confirmed: "bg-[#e0f2fe] text-black border-black",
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
    const toneClass =
      status === "REFUND"
        ? "bg-[#fef08a]"
        : status === "DELIVERY_FAILED"
          ? "bg-[#fed7aa]"
          : status === "REFUNDED"
            ? "bg-gray-100"
            : "bg-[#fecaca]";

    return (
      <div
        className={`flex items-start gap-3 border-2 border-black px-4 py-3 text-xs text-black shadow-[3px_3px_0_0_#000] ${toneClass}`}
      >
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-black" />
        <div className="space-y-1">
          <p className="font-black uppercase">
            {status === "REFUND"
              ? "Đơn hàng đang chờ hoàn tiền — Cửa hàng sẽ liên hệ với bạn để thực hiện chuyển khoản hoàn tiền."
              : status === "REFUNDED"
                ? "Đơn hàng đã được hoàn tiền thành công và thu hồi quyền lợi sản phẩm liên quan."
                : status === "DELIVERY_FAILED"
                  ? "Đơn hàng gặp sự cố khi giao hàng."
                  : "Đơn hàng này đã bị hủy."}
          </p>
          {failureReason && (
            <p className="font-semibold text-black">
              <strong>Lý do:</strong> {failureReason}
            </p>
          )}
          {status === "DELIVERY_FAILED" && (
            <p className="font-semibold text-black/85">
              {remainingRedeliveries > 0
                ? `Cửa hàng sẽ liên hệ với bạn để xác nhận thông tin và hỗ trợ giao lại hoặc hoàn tiền.`
                : "Đơn hàng đã vượt quá số lần giao lại tối đa (2 lần). Cửa hàng sẽ tiến hành hoàn tiền cho đơn hàng này."}
            </p>
          )}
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
                      className={`h-0.5 flex-1 transition-colors ${idx <= currentIdx ? "bg-black" : "border-t-2 border-dashed border-black/25"
                        }`}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}

                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 transition-all ${isDone
                      ? "border-black bg-primary text-black shadow-[2px_2px_0_0_#000]"
                      : isCurrent
                        ? "border-black bg-[#fef08a] text-black shadow-[2px_2px_0_0_#000]"
                        : "border-black/30 bg-white text-text-muted"
                      }`}
                  >
                    {isDone ? (
                      <Check size={16} strokeWidth={3} />
                    ) : isCurrent ? (
                      <Truck size={15} className="animate-pulse" />
                    ) : (
                      <Circle size={10} />
                    )}
                  </div>

                  {idx < steps.length - 1 ? (
                    <div
                      className={`h-0.5 flex-1 transition-colors ${idx < currentIdx ? "bg-black" : "border-t-2 border-dashed border-black/25"
                        }`}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}
                </div>

                <p
                  className={`mt-2.5 max-w-[136px] text-[11px] leading-snug ${isDone
                    ? "font-black uppercase text-primary-ink"
                    : isCurrent
                      ? "font-black uppercase text-black"
                      : "font-bold text-text-muted"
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
        <main className="flex-1 bg-background py-5 text-text-main lg:py-4">
          <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
            <div className="shrink-0">
              <CustomerSidebar />
            </div>
            <div
              role="status"
              aria-live="polite"
              className="neo-box-no-hover flex min-h-[320px] flex-1 flex-col items-center justify-center bg-white p-12 text-center"
            >
              <Loader2 size={28} className="animate-spin text-primary-ink" />
              <p className="mt-3 text-sm font-black uppercase text-black">
                Đang tải chi tiết đơn hàng #{orderId}...
              </p>
              <p className="mt-1 text-xs font-semibold text-text-muted">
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
        <main className="flex-1 bg-background py-5 text-text-main lg:py-4">
          <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
            <div className="shrink-0">
              <CustomerSidebar />
            </div>
            <div className="neo-box-no-hover flex min-h-[320px] flex-1 flex-col items-center justify-center bg-white p-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center border-2 border-black bg-primary/20 text-primary-ink shadow-[3px_3px_0_0_#000]">
                <Package size={28} />
              </div>
              <p className="mt-4 text-base font-black uppercase text-black">
                Không tìm thấy đơn hàng #{orderId}
              </p>
              <p className="mt-1 text-xs font-semibold text-text-muted">
                Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn.
              </p>
              <Link
                href={ROUTES.profile.orders}
                className="btn-primary mt-5 inline-flex items-center gap-1.5 text-xs font-black uppercase"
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
      effectiveStatus === "PARTIALLY_FULFILLED" ||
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
          ? `Đã hủy đơn hàng thành công! Đơn hàng đã chuyển sang trạng thái Chờ hoàn tiền — nhân viên sẽ liên hệ bạn để chuyển khoản hoàn tiền.${effectiveStatus === "PARTIALLY_FULFILLED" ? " Nhân vật của đơn này đã được thu hồi khỏi Thư viện." : ""
          }`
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
  const reviewableIndexes = getReviewableItemIndexes(order);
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
      <main className="flex-1 bg-background py-5 text-text-main lg:py-4">
        <div className="flex w-full flex-col gap-5 px-4 lg:flex-row lg:items-start lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>

          <section className="min-w-0 flex-1 space-y-4">
            {/* Unified Neo-Brutalist Top Card: Nav + Status + Stepper + Contextual Actions */}
            <div className="neo-box-no-hover overflow-hidden bg-white">
              {/* Row 1: Top Nav & Order Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
                <Link
                  href={ROUTES.profile.orders}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
                >
                  <ArrowLeft size={14} /> Trở lại
                </Link>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-black uppercase text-black">Đơn hàng #{order.id}</span>
                  <span className="hidden font-semibold text-text-muted sm:inline">
                    · Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}
                  </span>
                  <span
                    className={`border-2 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-[1px_1px_0_0_#000] ${STATUS_BADGE_CLASS[effectiveStatus]}`}
                  >
                    {STATUS_LABEL[effectiveStatus]}
                  </span>
                </div>
              </div>

              {/* Row 2: Order Status Stepper */}
              <div className="px-4 py-5 sm:px-5">
                <OrderStatusStepperContent
                  status={effectiveStatus}
                  orderKind={orderKind}
                  fulfillment={fulfillment}
                  failureReason={formatDeliveryFailureReason(order.delivery?.failureReason)}
                  attemptCount={order.delivery?.attemptCount}
                  maxAttempts={order.delivery?.maxAttempts}
                />
              </div>

              {/* Row 3: Contextual Action Bar */}
              {(isDelivered || canCancel) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-black bg-[#f7fbf8] px-4 py-3.5 sm:px-5">
                  <p className="text-xs font-semibold text-text-muted">
                    {isDelivered
                      ? "Vui lòng bấm \"Đã nhận hàng\" nếu bạn đã kiểm tra và hài lòng với sản phẩm."
                      : "Bạn có thể hủy đơn hàng trước khi đơn được bàn giao cho đơn vị vận chuyển."}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {isDelivered && (
                      <button
                        type="button"
                        disabled={isConfirming}
                        onClick={() => {
                          setConfirmError("");
                          setIsConfirmModalOpen(true);
                        }}
                        className="btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase"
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
                        className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase hover:border-red-600 hover:bg-red-50 hover:text-red-700"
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
              <div className="flex items-center gap-2.5 border-2 border-black bg-[#fef08a] px-4 py-3 text-xs font-bold text-black shadow-[3px_3px_0_0_#000]">
                <CheckCircle2 size={16} className="shrink-0 text-black" />
                <p>{cancelSuccessMessage}</p>
              </div>
            )}

            {confirmSuccess && (
              <div className="flex items-center gap-2.5 border-2 border-black bg-primary px-4 py-3 text-xs font-bold text-black shadow-[3px_3px_0_0_#000]">
                <CheckCircle2 size={16} className="shrink-0 text-black" />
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
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Left Column (7/12): Products & Payment Summary */}
              <div className="space-y-4 lg:col-span-7">
                <section className="neo-box-no-hover overflow-hidden bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                        <Store size={11} className="shrink-0" />
                        LUMINTRA
                      </span>
                      <h2 className="text-xs font-black uppercase tracking-wider text-black">
                        Sản phẩm đã đặt ({order.items.length})
                      </h2>
                    </div>
                  </div>

                  <div className="divide-y-2 divide-dashed divide-gray-200 px-4 sm:px-5">
                    {order.items.map((item, idx) => (
                      <div key={`${item.id}-${idx}`} className="py-3.5">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex min-w-0 items-center gap-3.5">
                            {item.previewUrl ? (
                              <img
                                src={storeImageUrl(item.previewUrl)}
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
                              {formatPrice(item.price * item.quantity)}
                            </p>
                            {item.quantity > 1 && (
                              <p className="mt-0.5 text-[11px] font-semibold text-text-muted tabular-nums">
                                {formatPrice(item.price)} / sp
                              </p>
                            )}
                          </div>
                        </div>
                        {item.productId && reviewableIndexes.has(idx) && (
                          <OrderItemReview productId={item.productId} productName={item.name} />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Integrated Neo-Brutalist Pricing & Payment Footer */}
                  <div className="divide-y-2 divide-dashed divide-black/15 border-t-2 border-black bg-[#f7fbf8] px-4 text-xs sm:px-5">
                    <div className="flex items-center justify-between py-2.5 text-text-muted">
                      <span className="font-bold uppercase">Tạm tính</span>
                      <span className="font-black text-black tabular-nums">
                        {formatPrice(order.subtotal)}
                      </span>
                    </div>

                    {(fulfillment.requiresDelivery || order.shipping > 0) && (
                      <div className="flex items-center justify-between py-2.5 text-text-muted">
                        <span className="font-bold uppercase">Phí vận chuyển</span>
                        <span className="font-black text-black tabular-nums">
                          {order.shipping === 0 ? "Miễn phí" : formatPrice(order.shipping)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-baseline justify-between py-3">
                      <span className="text-xs font-black uppercase text-black">Thành tiền</span>
                      <span className="text-lg font-black text-primary-ink tabular-nums sm:text-xl">
                        {formatPrice(order.total)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-bold text-text-muted">
                        <CreditCard size={13} className="text-primary-ink" />
                        Phương thức thanh toán ({order.paymentMethod})
                      </span>
                      <span
                        className={`border border-black px-2 py-0.5 text-[10px] font-black uppercase ${order.paymentStatus === "Paid"
                          ? "bg-primary text-black"
                          : order.paymentStatus === "Cancelled"
                            ? "bg-[#fecaca] text-black"
                            : "bg-[#fef08a] text-black"
                          }`}
                      >
                        {PAYMENT_LABEL[order.paymentStatus]}
                      </span>
                    </div>

                    {order.bankReferenceCode && (
                      <div className="flex items-center justify-between gap-2 py-2.5">
                        <span className="font-bold text-text-muted">Mã giao dịch</span>
                        <span className="border border-black/40 bg-white px-2 py-0.5 font-mono font-black text-black">
                          {order.bankReferenceCode}
                        </span>
                      </div>
                    )}

                    {order.paidAt && (
                      <div className="flex items-center justify-between gap-2 py-2.5">
                        <span className="font-bold text-text-muted">Xác nhận lúc</span>
                        <span className="font-black text-primary-ink">
                          {new Date(order.paidAt).toLocaleString("vi-VN")}
                        </span>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Right Column (5/12): Delivery Address, Carrier Info & Digital Entitlements */}
              <div className="space-y-4 lg:col-span-5">
                {fulfillment.requiresDelivery && (
                  <section className="neo-box-no-hover overflow-hidden bg-white">
                    <div className="flex items-center gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
                      <MapPin size={15} className="text-primary-ink" />
                      <h2 className="text-xs font-black uppercase tracking-wider text-black">
                        Địa chỉ &amp; Vận chuyển
                      </h2>
                    </div>

                    <div className="px-4 py-4 sm:px-5">
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-start gap-2.5">
                          <User size={14} className="mt-0.5 shrink-0 text-primary-ink" />
                          <p className="text-sm font-black text-black">{order.address.fullName}</p>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Phone size={14} className="mt-0.5 shrink-0 text-primary-ink" />
                          <p className="font-bold text-text-main">{order.address.phoneNumber || "—"}</p>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <MapPin size={14} className="mt-0.5 shrink-0 text-primary-ink" />
                          <p className="font-semibold leading-relaxed text-text-muted">
                            {order.address.fullAddress}
                          </p>
                        </div>
                      </div>

                      {order.delivery && (
                        <div className="mt-4 space-y-2.5 border-t-2 border-dashed border-black/15 pt-3.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-text-muted">Đơn vị vận chuyển</span>
                            <span className="font-black text-black">{order.delivery.provider}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-text-muted">Mã vận đơn</span>
                            <span className="border border-black bg-primary/15 px-2 py-0.5 font-mono font-black text-primary-ink">
                              {order.delivery.orderId}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-text-muted">Trạng thái vận chuyển</span>
                            <span className="text-right font-black text-black">
                              {formatDeliveryStatusLabel(order.delivery.rawStatus, order.delivery.status)}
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
                                    className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
                                  >
                                    <MapPin size={13} /> Xem bản đồ trực tiếp
                                  </button>
                                )}
                                <a
                                  href={tracking.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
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
                  <section className="neo-box-no-hover overflow-hidden bg-white">
                    <div className="flex items-center gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
                      <Crown size={15} className="text-primary-ink" />
                      <h2 className="text-xs font-black uppercase tracking-wider text-black">
                        Gói hội viên kỹ thuật số
                      </h2>
                    </div>

                    <div className="px-4 py-4 sm:px-5">
                      <div
                        className={`flex items-start gap-2.5 border-2 border-black px-3.5 py-3 text-xs font-bold text-black ${order.paymentStatus === "Paid" ? "bg-primary/25" : "bg-[#fef08a]/70"
                          }`}
                      >
                        {order.paymentStatus === "Paid" ? (
                          <CheckCircle size={15} className="mt-0.5 shrink-0 text-primary-ink" />
                        ) : (
                          <Clock size={15} className="mt-0.5 shrink-0 text-black" />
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
                          className="btn-primary mt-3.5 inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-black uppercase"
                        >
                          Xem gói hội viên
                        </Link>
                      )}
                    </div>
                  </section>
                )}

                {fulfillment.requiresCharacterEntitlement && (
                  <section className="neo-box-no-hover overflow-hidden bg-white">
                    <div className="flex items-center gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
                      <h2 className="text-xs font-black uppercase tracking-wider text-black">
                        Character kỹ thuật số
                      </h2>
                    </div>

                    <div className="px-4 py-4 sm:px-5">
                      <div
                        className={`flex items-start gap-2.5 border-2 border-black px-3.5 py-3 text-xs font-bold text-black ${entitlementComplete ? "bg-primary/25" : "bg-[#fef08a]/70"
                          }`}
                      >
                        {entitlementComplete ? (
                          <CheckCircle size={15} className="mt-0.5 shrink-0 text-primary-ink" />
                        ) : (
                          <Clock size={15} className="mt-0.5 shrink-0 text-black" />
                        )}
                        <p className="leading-relaxed">{entitlementMessage}</p>
                      </div>
                      {entitlementComplete && (
                        <Link
                          href={ROUTES.profile.gallery}
                          className="btn-primary mt-3.5 inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-black uppercase"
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
          isPaid={
            effectiveStatus === "PROCESSING" ||
            effectiveStatus === "PARTIALLY_FULFILLED" ||
            effectiveStatus === "Preparing" ||
            effectiveStatus === "Confirmed"
          }
          revokesCharacters={effectiveStatus === "PARTIALLY_FULFILLED"}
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
