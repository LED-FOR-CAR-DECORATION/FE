"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import Link from "next/link";
import { CheckCircle, Clock } from "lucide-react";
import Header from "@/components/layout/Header";
import SePayOrderPaymentCard from "@/features/order/components/SePayOrderPaymentCard";
import { useCart } from "@/features/cart/context/CartContext";
import { useOrder } from "@/features/order/context/OrderContext";
import { ROUTES, orderPath } from "@/config/routes";

function ResultContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") ?? "";
  const paymentCode = searchParams.get("paymentCode") ?? undefined;
  const isPaidParam = searchParams.get("paid") === "1";
  const freeParam = searchParams.get("free") === "1";
  const { refreshCart } = useCart();
  const { order, refreshOrder: refreshOrders } = useOrder(orderId ?? undefined);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  // Khi đơn đã tải thì tin số tiền của đơn; tham số `free` chỉ tránh chớp thẻ QR trong lúc đang tải.
  const isFree = order ? order.total === 0 && order.paymentStatus === "Paid" : freeParam;
  const isPaid = isPaidParam || isFree || order?.paymentStatus === "Paid";

  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center bg-background px-4 py-10">
        {isPaid || !orderId ? (
          <div className="neo-box-no-hover w-full max-w-lg bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center border-2 border-black bg-primary text-black shadow-[3px_3px_0_0_#000]">
              <CheckCircle size={32} />
            </div>
            <h1 className="text-2xl font-black uppercase">
              {isFree ? "Xác nhận đơn 0 VND thành công!" : isPaid ? "Thanh toán & Đặt hàng thành công!" : "Đặt hàng thành công!"}
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              {isFree
                ? "Đơn hàng không cần thanh toán và đang được hệ thống xử lý."
                : isPaid
                ? "Giao dịch SePay của bạn đã được xác nhận. Đơn hàng đang được hệ thống xử lý."
                : "Đơn hàng của bạn đã được ghi nhận trên hệ thống."}
            </p>
            {orderId && <p className="my-5 text-xl font-black text-primary-dark">#{orderId}</p>}
            <div className="flex flex-col gap-3">
              <Link href={orderId ? orderPath(orderId) : ROUTES.profile.orders} className="btn-primary">
                Xem chi tiết đơn hàng
              </Link>
              <Link href={ROUTES.products} className="btn-secondary">
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-3xl space-y-5">
            <div className="neo-box-no-hover bg-white p-6 text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-amber-500 bg-amber-50 px-3 py-1 text-xs font-black text-amber-800">
                <Clock size={14} />
                Đơn hàng #{orderId} đang chờ thanh toán
              </div>
              <h1 className="text-2xl font-black uppercase">Hoàn tất thanh toán qua SePay VietQR</h1>
              <p className="mt-1.5 text-sm text-text-muted">
                Vui lòng quét mã QR bên dưới hoặc chuyển khoản đúng nội dung để hệ thống tự động xác nhận đơn hàng.
              </p>
            </div>

            <SePayOrderPaymentCard
              orderId={orderId}
              initialPaymentCode={paymentCode || order?.paymentCode}
              redirectOnSuccess
              onPaymentSuccess={() => {
                void refreshOrders();
              }}
            />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href={orderPath(orderId)} className="btn-secondary">
                Xem chi tiết đơn hàng
              </Link>
              <Link href={ROUTES.profile.orders} className="btn-secondary">
                Về lịch sử đơn hàng
              </Link>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

export default function CheckoutResultPage() {
  return (
    <Suspense fallback={<main className="min-h-screen grid place-items-center">Đang tải kết quả...</main>}>
      <ResultContent />
    </Suspense>
  );
}
