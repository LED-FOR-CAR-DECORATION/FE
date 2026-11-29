"use client";

import CommissionPagination from "@/features/commission/components/CommissionPagination";
import {
  getCharacterOrderComposition,
  getCharacterRevenue,
  getCharacterSaleItems,
  type CharacterOrderComposition,
} from "@/features/order/character-orders";
import { useOrders } from "@/features/order/context/OrderContext";
import type { PaymentStatus } from "@/features/order/types";
import { useAdaptiveListRows } from "@/hooks/useAdaptiveListRows";
import { formatPrice } from "@/lib/currency";
import {
  CalendarDays,
  CheckCircle,
  Eye,
  Image as ImageIcon,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  Pending: "Chưa thanh toán",
  Paid: "Đã thanh toán",
  Failed: "Thanh toán thất bại",
  Cancelled: "Đã hủy",
};

const PAYMENT_CLASS: Record<PaymentStatus, string> = {
  Pending: "bg-[#fef08a] text-black",
  Paid: "bg-primary text-black",
  Failed: "bg-[#fecaca] text-black",
  Cancelled: "bg-gray-200 text-black",
};

function isInDateRange(createdAt: string, from: string, to: string) {
  const date = createdAt.slice(0, 10);
  return (!from || date >= from) && (!to || date <= to);
}

const CHARACTER_DETAILS = ["character"] as const;

export default function CharacterOrdersPage() {
  const { orders, isLoading, refreshOrders } = useOrders({ details: CHARACTER_DETAILS });
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState<PaymentStatus | "All">("All");
  const [compositionFilter, setCompositionFilter] = useState<CharacterOrderComposition | "All">("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);

  const { rows: pageSize } = useAdaptiveListRows({
    chromeHeight: 340,
    estimatedRowHeight: 58,
    minRows: 4,
    maxRows: 10,
  });

  const rows = useMemo(
    () =>
      orders
        .map((order) => ({
          order,
          characters: getCharacterSaleItems(order),
          composition: getCharacterOrderComposition(order),
          revenue: getCharacterRevenue(order),
        }))
        .filter(({ order, characters, composition }) => {
          const normalized = query.trim().toLowerCase();
          const matchesQuery =
            !normalized ||
            [order.id, order.customer.fullName, order.customer.email, ...characters.map((item) => item.name)].some(
              (value) => value.toLowerCase().includes(normalized),
            );
          return (
            matchesQuery &&
            (payment === "All" || order.paymentStatus === payment) &&
            (compositionFilter === "All" || composition === compositionFilter) &&
            isInDateRange(order.createdAt, from, to)
          );
        }),
    [compositionFilter, from, orders, payment, query, to],
  );

  const characterOrders = useMemo(() => rows.filter(({ characters }) => characters.length > 0), [rows]);
  const totalCharacters = useMemo(
    () => characterOrders.reduce((sum, row) => sum + row.characters.reduce((count, item) => count + item.quantity, 0), 0),
    [characterOrders],
  );
  const revenue = useMemo(
    () =>
      characterOrders.reduce<number | null>(
        (sum, row) => (sum === null || row.revenue === null ? null : sum + row.revenue),
        0,
      ),
    [characterOrders],
  );

  const totalPages = Math.max(1, Math.ceil(characterOrders.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    if (page >= totalPages) setPage(Math.max(0, totalPages - 1));
  }, [page, totalPages]);

  const pagedOrders = useMemo(
    () => characterOrders.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [characterOrders, safePage, pageSize],
  );

  const reset = () => {
    setQuery("");
    setPayment("All");
    setCompositionFilter("All");
    setFrom("");
    setTo("");
    setPage(0);
  };

  return (
    <div className="manager-neo-dashboard flex min-h-[calc(100dvh-114px)] w-full flex-col gap-3 font-sans text-black xl:h-[calc(100dvh-114px)]">
      {/* 3-Tier Workspace Header & Toolbar */}
      <header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-black uppercase tracking-widest text-primary-ink">
            Manager Workspace
          </p>
          <h1 className="mt-0.5 pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Quản lý đơn nhân vật
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Theo dõi đơn hàng, doanh thu và tình trạng thanh toán nhân vật kỹ thuật số.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black shadow-[2px_2px_0_0_#000]">
            <CalendarDays size={14} aria-hidden="true" />
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(0);
              }}
              aria-label="Từ ngày"
              className="bg-transparent font-mono text-xs font-bold focus:outline-none"
            />
            <span>–</span>
            <input
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(0);
              }}
              aria-label="Đến ngày"
              className="bg-transparent font-mono text-xs font-bold focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={reset}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Đặt lại
          </button>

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

      {/* Compact Metrics & Filter Strip */}
      <div className="grid shrink-0 gap-3 lg:grid-cols-[auto_1fr]">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="neo-box-no-hover flex items-center gap-2.5 bg-white px-3 py-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-primary/25">
              <Package size={15} />
            </span>
            <div className="min-w-0">
              <p className="truncate pt-0.5 text-[10px] font-black uppercase leading-normal text-text-muted">
                Tổng đơn
              </p>
              <p className="font-mono text-sm font-black tabular-nums">{characterOrders.length}</p>
            </div>
          </div>
          <div className="neo-box-no-hover flex items-center gap-2.5 bg-white px-3 py-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-[#e0f2fe]">
              <ImageIcon size={15} />
            </span>
            <div className="min-w-0">
              <p className="truncate pt-0.5 text-[10px] font-black uppercase leading-normal text-text-muted">
                NV đã bán
              </p>
              <p className="font-mono text-sm font-black tabular-nums">{totalCharacters}</p>
            </div>
          </div>
          <div className="neo-box-no-hover flex items-center gap-2.5 bg-white px-3 py-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-[#fef08a]">
              <WalletCards size={15} />
            </span>
            <div className="min-w-0">
              <p className="truncate pt-0.5 text-[10px] font-black uppercase leading-normal text-text-muted">
                Doanh thu
              </p>
              <p className="truncate font-mono text-sm font-black text-primary-ink tabular-nums">
                {revenue === null ? "Chưa phân bổ" : formatPrice(revenue)}
              </p>
            </div>
          </div>
        </div>

        <div className="neo-box-no-hover flex flex-wrap items-center gap-2 bg-white px-3 py-2">
          <label className="relative flex min-w-[200px] flex-1 items-center gap-2 border-2 border-black bg-[#f7fbf8] px-2.5 py-1.5 text-xs">
            <Search size={14} className="shrink-0 text-black" aria-hidden="true" />
            <input
              className="w-full bg-transparent font-bold text-black focus:outline-none"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              placeholder="Tìm mã đơn, khách hàng, nhân vật..."
            />
          </label>
          <select
            className="border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black focus:outline-none"
            value={payment}
            onChange={(event) => {
              setPayment(event.target.value as PaymentStatus | "All");
              setPage(0);
            }}
            aria-label="Lọc trạng thái thanh toán"
          >
            <option value="All">Tất cả thanh toán</option>
            {Object.entries(PAYMENT_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black focus:outline-none"
            value={compositionFilter}
            onChange={(event) => {
              setCompositionFilter(event.target.value as CharacterOrderComposition | "All");
              setPage(0);
            }}
            aria-label="Lọc loại đơn"
          >
            <option value="All">Tất cả loại đơn</option>
            <option value="Character-only">Chỉ nhân vật</option>
            <option value="Mixed order">Đơn hỗn hợp (LED + NV)</option>
            <option value="Bundle">Gói combo</option>
          </select>
        </div>
      </div>

      {/* Standardized Table Card */}
      <section className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full table-fixed border-collapse text-left text-sm">
            <colgroup>
              <col className="w-[10%]" />
              <col className="w-[14%]" />
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col className="w-[11%]" />
              <col className="w-[11%]" />
              <col className="w-[8%]" />
              <col className="w-[6%]" />
            </colgroup>
            <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
              <tr>
                <th className="px-3.5 py-2.5">Mã đơn</th>
                <th className="px-3 py-2.5">Thời gian</th>
                <th className="px-3.5 py-2.5">Khách hàng</th>
                <th className="px-3.5 py-2.5">Nhân vật</th>
                <th className="px-3 py-2.5">Loại đơn</th>
                <th className="px-3 py-2.5 text-right">Doanh thu NV</th>
                <th className="px-3 py-2.5 text-center">Thanh toán</th>
                <th className="px-3.5 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-black/15">
              {pagedOrders.map(({ order, characters, composition, revenue: rowRevenue }) => (
                <tr key={order.id} className="transition-colors hover:bg-[#f3faf5]">
                  <td className="px-3.5 py-2 font-mono font-black text-primary-ink">#{order.id}</td>
                  <td className="px-3 py-2 font-mono text-xs text-text-muted tabular-nums">
                    {new Date(order.createdAt).toLocaleString("vi-VN")}
                  </td>
                  <td className="px-3.5 py-2">
                    <p className="truncate font-bold text-black" title={order.customer.fullName}>
                      {order.customer.fullName}
                    </p>
                    <p className="truncate text-xs text-text-muted" title={order.customer.email}>
                      {order.customer.email}
                    </p>
                  </td>
                  <td className="px-3.5 py-2">
                    <div className="flex items-center gap-2">
                      {characters.slice(0, 1).map((item) => (
                        <div key={item.id} title={`${item.name} × ${item.quantity}`} className="flex min-w-0 items-center gap-1.5">
                          <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden border border-black bg-primary/10">
                            {item.previewUrl ? (
                              <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <ImageIcon size={12} />
                            )}
                          </span>
                          <span className="truncate text-xs font-bold text-black">
                            {item.name} ×{item.quantity}
                          </span>
                        </div>
                      ))}
                      {characters.length > 1 && (
                        <span className="shrink-0 font-mono text-xs font-black text-text-muted">
                          +{characters.length - 1}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs font-bold text-black">
                    {composition === "Character-only"
                      ? "Chỉ nhân vật"
                      : composition === "Mixed order"
                        ? "Đơn hỗn hợp"
                        : "Gói combo"}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-black text-primary-ink tabular-nums">
                    {rowRevenue === null ? (
                      <span className="font-sans text-xs font-medium text-text-muted">Chưa phân bổ</span>
                    ) : (
                      formatPrice(rowRevenue)
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span
                      title={PAYMENT_LABEL[order.paymentStatus]}
                      className={`inline-flex max-w-full items-center gap-1 truncate border-2 border-black px-2 py-0.5 text-xs font-black uppercase leading-normal ${
                        PAYMENT_CLASS[order.paymentStatus]
                      }`}
                    >
                      {order.paymentStatus === "Paid" && <CheckCircle size={11} className="shrink-0" />}
                      {PAYMENT_LABEL[order.paymentStatus]}
                    </span>
                  </td>
                  <td className="px-3.5 py-2 text-right">
                    <div className="inline-flex flex-nowrap items-center justify-end gap-1">
                      <Link
                        href={`/manager/character-orders/${order.id}`}
                        aria-label={`Xem chi tiết đơn nhân vật #${order.id}`}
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
              ))}
              {pagedOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center font-semibold text-text-muted">
                    Không có đơn nhân vật phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <CommissionPagination
        page={safePage}
        size={pageSize}
        totalElements={characterOrders.length}
        totalPages={totalPages}
        onPageChange={setPage}
        className="mt-auto shrink-0"
      />
    </div>
  );
}
