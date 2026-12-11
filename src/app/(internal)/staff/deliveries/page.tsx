"use client";

import CommissionPagination from "@/features/commission/components/CommissionPagination";
import { useOrders } from "@/features/order/context/OrderContext";
import { formatDeliveryFailureReason } from "@/features/order/deliveryLocalization";
import type { OrderStatus } from "@/features/order/types";
import { useAdaptiveListRows } from "@/hooks/useAdaptiveListRows";
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  Copy,
  Eye,
  Package,
  RefreshCw,
  Search,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ROUTES, staffOrderPath } from "@/config/routes";
import { formatPrice } from "@/lib/currency";

type StatusFilter = OrderStatus | "All";
type Delivery = {
  id: string;
  orderId: string;
  trackingCode: string;
  customer: string;
  phone: string;
  address: string;
  service: string;
  createdAt: string;
  expectedAt: string;
  cod: number;
  status: OrderStatus;
  lastUpdate: string;
  failureReason?: string;
  attemptCount?: number;
  maxAttempts?: number;
};

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", className: "bg-[#fef08a] text-black" },
  PROCESSING: { label: "Chờ đóng hàng", className: "bg-[#e0f2fe] text-black" },
  PARTIALLY_FULFILLED: { label: "Đã cấp NV & chờ đóng", className: "bg-[#ede9fe] text-black" },
  SHIPPING: { label: "Đang vận chuyển", className: "bg-[#cffafe] text-black" },
  DELIVERED: { label: "Đã giao", className: "bg-[#d1fae5] text-black" },
  COMPLETED: { label: "Đã hoàn thành", className: "bg-primary text-black" },
  DELIVERY_FAILED: { label: "Giao thất bại", className: "bg-[#fed7aa] text-black" },
  REFUND: { label: "Cần hoàn tiền", className: "bg-[#fde047] text-black" },
  REFUNDED: { label: "Đã hoàn tiền", className: "bg-gray-200 text-black" },
  CANCELED: { label: "Đã hủy", className: "bg-[#fecaca] text-black" },
  PendingPayment: { label: "Chờ thanh toán", className: "bg-[#fef08a] text-black" },
  Preparing: { label: "Chờ đóng hàng", className: "bg-[#e0f2fe] text-black" },
  HandedOver: { label: "Đã cấp NV & chờ đóng", className: "bg-[#ede9fe] text-black" },
  Shipping: { label: "Đang vận chuyển", className: "bg-[#cffafe] text-black" },
  Delivered: { label: "Đã giao", className: "bg-[#d1fae5] text-black" },
  Completed: { label: "Đã hoàn thành", className: "bg-primary text-black" },
  Cancelled: { label: "Đã hủy", className: "bg-[#fecaca] text-black" },
  Pending: { label: "Chờ thanh toán", className: "bg-[#fef08a] text-black" },
  Confirmed: { label: "Chờ đóng hàng", className: "bg-[#e0f2fe] text-black" },
  Created: { label: "Chờ đóng hàng", className: "bg-[#e0f2fe] text-black" },
};

const FILTER_STATUS_KEYS: OrderStatus[] = [
  "PENDING_PAYMENT",
  "PROCESSING",
  "PARTIALLY_FULFILLED",
  "SHIPPING",
  "DELIVERED",
  "COMPLETED",
  "DELIVERY_FAILED",
  "REFUND",
  "REFUNDED",
  "CANCELED",
];

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: "bg-gray-100 text-black",
  };
  return (
    <span
      title={config.label}
      className={`inline-flex max-w-full items-center truncate border-2 border-black px-2 py-0.5 text-xs font-black uppercase leading-normal ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function ActivityTimeline({ delivery }: { delivery: Delivery }) {
  const isPartiallyFulfilled =
    delivery.status === "PARTIALLY_FULFILLED" || delivery.status === "HandedOver";
  const steps = [
    { label: "Chờ thanh toán", done: true },
    {
      label: isPartiallyFulfilled
        ? "Đã cấp nhân vật và chờ đóng hàng"
        : "Chờ đóng hàng",
      done: delivery.status !== "PENDING_PAYMENT",
    },
    {
      label: "Đang vận chuyển (AhaMove)",
      done: ["SHIPPING", "DELIVERED", "COMPLETED"].includes(delivery.status),
    },
    { label: "Đã giao", done: ["DELIVERED", "COMPLETED"].includes(delivery.status) },
    { label: "Đã hoàn thành", done: delivery.status === "COMPLETED" },
  ];
  return (
    <div className="space-y-1">
      {steps.map((step, index) => {
        const isCurrent =
          step.done && (index === steps.length - 1 || !steps[index + 1].done);
        return (
          <div
            key={step.label}
            className={`relative flex gap-3 border-2 p-2.5 ${
              isCurrent ? "border-black bg-[#fef9c3]" : "border-transparent"
            }`}
          >
            <div className="relative flex w-5 shrink-0 justify-center">
              {index < steps.length - 1 && (
                <span
                  className={`absolute top-5 h-full w-0.5 ${
                    step.done ? "bg-black" : "bg-black/20"
                  }`}
                />
              )}
              <span
                className={`relative z-10 grid h-5 w-5 place-items-center border border-black ${
                  step.done ? "bg-primary text-black" : "bg-white text-black/40"
                }`}
              >
                {step.done ? <CheckCircle size={12} /> : <Circle size={9} />}
              </span>
            </div>
            <div className="min-w-0">
              <p
                className={`text-xs font-black uppercase ${
                  step.done ? "text-black" : "text-black/45"
                }`}
              >
                {step.label}
              </p>
              <p className="font-mono text-[11px] font-semibold text-text-muted">
                {step.done ? delivery.createdAt : "Chưa có thông tin"}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const DELIVERY_DETAILS = ["delivery"] as const;

export default function DeliveriesPage() {
  const { orders, isLoading, refreshOrders } = useOrders({ details: DELIVERY_DETAILS });
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { rows: pageSize } = useAdaptiveListRows({
    chromeHeight: 330,
    estimatedRowHeight: 58,
    minRows: 4,
    maxRows: 8,
  });

  const deliveries = useMemo<Delivery[]>(
    () =>
      orders
        .filter((order) => order.delivery)
        .map((order) => ({
          id: order.delivery!.orderId,
          orderId: order.id,
          trackingCode: order.delivery!.orderId,
          customer: order.customer.fullName,
          phone: order.address.phoneNumber,
          address: order.address.fullAddress,
          service: "AhaMove Hỏa tốc",
          createdAt: new Date(order.delivery!.createdAt).toLocaleString("vi-VN"),
          expectedAt: new Date(order.delivery!.expectedAt).toLocaleDateString("vi-VN"),
          cod: order.paymentStatus === "Paid" ? 0 : order.total,
          status: order.status,
          lastUpdate:
            formatDeliveryFailureReason(order.delivery!.failureReason) ||
            "Đơn vận chuyển đã được tạo",
          failureReason: formatDeliveryFailureReason(order.delivery!.failureReason),
          attemptCount: order.delivery!.attemptCount,
          maxAttempts: order.delivery!.maxAttempts,
        })),
    [orders],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return deliveries.filter(
      (delivery) =>
        (statusFilter === "All" || delivery.status === statusFilter) &&
        (!query ||
          [delivery.id, delivery.orderId, delivery.trackingCode, delivery.customer, delivery.phone].some(
            (value) => value.toLowerCase().includes(query),
          )),
    );
  }, [deliveries, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    if (page >= totalPages) setPage(Math.max(0, totalPages - 1));
  }, [page, totalPages]);

  const pagedDeliveries = useMemo(
    () => filtered.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [filtered, safePage, pageSize],
  );

  const selected =
    deliveries.find((delivery) => delivery.id === selectedId) ??
    pagedDeliveries[0] ??
    filtered[0] ??
    deliveries[0];

  const handleCopyCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
      setCopiedId(code);
      window.setTimeout(() => setCopiedId((prev) => (prev === code ? null : prev)), 1800);
    }
  };

  return (
    <div className="manager-neo-dashboard viewport-lock-xl flex w-full flex-col gap-3 font-sans text-black">
      {/* 3-Tier Workspace Header & Toolbar */}
      <header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Quản lý vận chuyển
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Theo dõi hành trình giao hàng AhaMove, xử lý đơn giao thất bại và đối chiếu vận đơn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black shadow-[2px_2px_0_0_#000]">
            <span className="shrink-0 uppercase text-black/65">Trạng thái:</span>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(0);
              }}
              aria-label="Lọc trạng thái vận chuyển"
              className="bg-transparent font-bold text-black focus:outline-none"
            >
              <option value="All">Tất cả ({deliveries.length})</option>
              {FILTER_STATUS_KEYS.map((key) => (
                <option key={key} value={key}>
                  {STATUS_CONFIG[key].label}
                </option>
              ))}
            </select>
          </label>

          <Link
            href={ROUTES.staff.orders}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Đơn hàng
          </Link>

          <button
            type="button"
            onClick={() => void refreshOrders()}
            disabled={isLoading}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} aria-hidden="true" />
            Làm mới
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(380px,0.9fr)]">
        {/* Left: Search + Table + Detached Pager */}
        <div className="flex min-h-0 flex-col gap-3">
          <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
            {/* Compact Search Strip */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-black bg-[#f7fbf8] px-3.5 py-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-black"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(0);
                  }}
                  placeholder="Tìm mã vận đơn, mã đơn, tên khách hoặc SĐT..."
                  className="w-full border-2 border-black bg-white py-1.5 pl-8 pr-8 text-xs font-bold text-black focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(0);
                    }}
                    aria-label="Xóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-black/60 hover:text-black"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <span className="shrink-0 font-mono text-xs font-black text-black">
                {filtered.length} vận đơn
              </span>
            </div>

            {/* Table */}
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full table-fixed border-collapse text-left text-sm">
                <colgroup>
                  <col className="w-[24%]" />
                  <col className="w-[26%]" />
                  <col className="w-[15%]" />
                  <col className="w-[22%]" />
                  <col className="w-[13%]" />
                </colgroup>
                <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
                  <tr>
                    <th className="px-3.5 py-2.5">Mã vận đơn</th>
                    <th className="px-3.5 py-2.5">Khách nhận</th>
                    <th className="px-3 py-2.5">Dự kiến</th>
                    <th className="px-3 py-2.5">Trạng thái</th>
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-black/15">
                  {pagedDeliveries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-sm font-bold text-text-muted">
                        Không tìm thấy đơn vận chuyển phù hợp.
                      </td>
                    </tr>
                  ) : (
                    pagedDeliveries.map((delivery) => {
                      const isSelected = selected?.id === delivery.id;
                      return (
                        <tr
                          key={delivery.id}
                          onClick={() => setSelectedId(delivery.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-[#e9f5ed]" : "hover:bg-[#f3faf5]"
                          }`}
                        >
                          <td className="px-3.5 py-2">
                            <p className="truncate font-mono text-xs font-black text-primary-ink" title={delivery.trackingCode}>
                              {delivery.trackingCode}
                            </p>
                            <p className="truncate font-mono text-[11px] font-bold text-text-muted">
                              Đơn #{delivery.orderId}
                            </p>
                          </td>
                          <td className="px-3.5 py-2">
                            <p className="truncate font-bold text-black" title={delivery.customer}>
                              {delivery.customer}
                            </p>
                            <p className="truncate font-mono text-xs text-text-muted">{delivery.phone}</p>
                          </td>
                          <td className="px-3 py-2 font-mono text-xs font-bold text-black tabular-nums">
                            {delivery.expectedAt}
                          </td>
                          <td className="px-3 py-2">
                            <StatusBadge status={delivery.status} />
                          </td>
                          <td
                            className="px-3.5 py-2 text-right"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div className="inline-flex flex-nowrap items-center justify-end gap-1">
                              <Link
                                href={staffOrderPath(delivery.orderId)}
                                aria-label={`Xem chi tiết đơn hàng #${delivery.orderId}`}
                                title="Chi tiết"
                                className="group/btn inline-flex h-8 items-center border-2 border-black bg-white px-2 text-xs font-black uppercase text-black transition-colors hover:bg-primary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                              >
                                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 motion-reduce:transition-none group-hover/btn:ml-1.5 group-hover/btn:max-w-[84px] group-hover/btn:opacity-100 group-focus-visible/btn:ml-1.5 group-focus-visible/btn:max-w-[84px] group-focus-visible/btn:opacity-100">
                                  Chi tiết
                                </span>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <CommissionPagination
            page={safePage}
            size={pageSize}
            totalElements={filtered.length}
            totalPages={totalPages}
            onPageChange={setPage}
            className="mt-auto shrink-0"
          />
        </div>

        {/* Right: Selected Delivery Detail Panel */}
        <section className="neo-box-no-hover flex min-h-0 flex-col overflow-hidden bg-white">
          {selected ? (
            <>
              <div className="flex shrink-0 items-start justify-between gap-3 border-b-2 border-black bg-[#f7fbf8] px-4 py-3">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-black uppercase tracking-wider text-text-muted">
                    Mã vận đơn · Đơn #{selected.orderId}
                  </p>
                  <h2 className="truncate font-mono text-lg font-black text-primary-ink" title={selected.trackingCode}>
                    {selected.trackingCode}
                  </h2>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
                {selected.status === "DELIVERY_FAILED" && (
                  <div className="border-2 border-black bg-[#fed7aa] p-3 text-xs text-black">
                    <p className="font-black uppercase">
                      Đơn giao thất bại — Cần giao lại hoặc hoàn tiền
                      {typeof selected.attemptCount === "number"
                        ? ` (${selected.attemptCount}/${selected.maxAttempts ?? 3})`
                        : ""}
                    </p>
                    {selected.failureReason && (
                      <p className="mt-1 font-medium">
                        <strong>Lý do:</strong> {selected.failureReason}
                      </p>
                    )}
                    <Link
                      href={staffOrderPath(selected.orderId)}
                      className="mt-1.5 inline-flex items-center gap-1 font-black uppercase underline"
                    >
                      Xử lý trong chi tiết đơn →
                    </Link>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 border-2 border-black bg-[#f7fbf8] p-3 text-xs">
                  <div>
                    <p className="font-bold uppercase text-text-muted">Người nhận</p>
                    <p className="mt-0.5 font-black text-black">{selected.customer}</p>
                  </div>
                  <div>
                    <p className="font-bold uppercase text-text-muted">Số điện thoại</p>
                    <p className="mt-0.5 font-mono font-black text-black">{selected.phone}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="font-bold uppercase text-text-muted">Địa chỉ giao hàng</p>
                    <p className="mt-0.5 font-bold text-black">{selected.address}</p>
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-black">
                      Hành trình đơn hàng
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(selected.trackingCode)}
                      className="inline-flex items-center gap-1 border border-black bg-white px-2 py-0.5 text-[11px] font-bold hover:bg-primary/20"
                    >
                      <Copy size={12} />
                      {copiedId === selected.trackingCode ? "Đã chép" : "Sao chép mã"}
                    </button>
                  </div>
                  <ActivityTimeline delivery={selected} />
                </div>

                <div className="grid gap-3 border-t-2 border-black pt-3 sm:grid-cols-2">
                  <div className="border-2 border-black bg-white p-3 text-xs">
                    <div className="mb-1 flex items-center gap-1.5 font-black uppercase">
                      <UserRound size={14} /> Tài xế AhaMove
                    </div>
                    <p className="text-text-muted">Hệ thống điều phối tài xế gần nhất theo trạng thái đơn.</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-xs">
                    <div className="mb-1 flex items-center gap-1.5 font-black uppercase">
                      <Package size={14} /> Phí vận chuyển
                    </div>
                    <p className="flex justify-between font-bold">
                      <span>Phí dự kiến</span>
                      <span className="font-mono font-black text-primary-ink">
                        {formatPrice(selected.cod > 0 ? Math.max(0, selected.cod * 0.05) : 0)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-black bg-[#f7fbf8] px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => void refreshOrders()}
                  disabled={isLoading}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                >
                  <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
                  Làm mới
                </button>
                <Link
                  href={staffOrderPath(selected.orderId)}
                  className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black"
                >
                  <Truck size={13} />
                  Xem chi tiết đơn
                </Link>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-sm font-bold text-text-muted">
              <Truck className="mb-2 h-8 w-8 text-black/40" />
              Chọn một vận đơn để xem hành trình chi tiết.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
