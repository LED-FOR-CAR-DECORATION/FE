"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  FileSearch,
  Filter,
  Loader2,
  ReceiptText,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  fetchManagerOrderAuditDetail,
  fetchManagerRevenueDrilldown,
  type ManagerOrderAuditDetail,
  type ManagerRevenueDrilldown,
  type RevenueSourceItem,
} from "@/lib/api/dashboard";
import {
  getManagementCommission,
  type CommissionManagementDetail,
} from "@/features/commission/services/management-commission.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { canAccess, ROUTES, staffOrderPath } from "@/config/routes";
import { formatPrice } from "@/lib/currency";
import {
  buildRevenueCsv,
  CATEGORY_TABS,
  downloadRevenueCsv,
  filterAndSortRevenueItems,
  filterRevenueItems,
  formatCustomerDisplay,
  formatDateTimeCompact,
  formatShortDateLabel,
  GATEWAY_LABELS,
  getStatusMeta,
  resolveAccentBarColor,
  resolveCategoryLabel,
  SORT_OPTIONS,
  toReportingDateIso,
  type RevenueSortOption,
} from "../revenueDrilldown.utils";

export interface RevenueDrilldownQuery {
  month: string;
  category?: string;
  productId?: number;
  date?: string;
  titleHint?: string;
}

const PAGE_SIZE = 20;

interface RevenueDrilldownDrawerProps {
  query: RevenueDrilldownQuery | null;
  monthTotalRevenue?: number;
  onClose: () => void;
  onChangeQuery: (next: RevenueDrilldownQuery) => void;
}

export default function RevenueDrilldownDrawer({
  query,
  monthTotalRevenue,
  onClose,
  onChangeQuery,
}: RevenueDrilldownDrawerProps) {
  const { user } = useAuth();
  const listContainerRef = useRef<HTMLDivElement>(null);

  // Per-month cache keyed by [month][category] so category tab counts and tab switches are instant.
  const [monthCategoryCache, setMonthCategoryCache] = useState<
    Record<string, Record<string, ManagerRevenueDrilldown>>
  >({});
  const [productData, setProductData] = useState<ManagerRevenueDrilldown | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<RevenueSortOption>("newest");
  const [page, setPage] = useState(1);

  const [expandedItem, setExpandedItem] = useState<{
    sourceType: "ORDER" | "COMMISSION";
    id: number;
  } | null>(null);
  const [orderDetails, setOrderDetails] = useState<Record<number, ManagerOrderAuditDetail>>({});
  const [loadingOrderId, setLoadingOrderId] = useState<number | null>(null);
  const [orderDetailError, setOrderDetailError] = useState<string | null>(null);
  const [commissionDetails, setCommissionDetails] = useState<Record<number, CommissionManagementDetail>>({});
  const [loadingCommissionId, setLoadingCommissionId] = useState<number | null>(null);
  const [commissionDetailError, setCommissionDetailError] = useState<string | null>(null);

  const activeCategory = query?.productId != null ? null : query?.category || "ALL";
  const queryMonth = query?.month ?? "";
  const queryProductId = query?.productId;
  const queryDate = query?.date;

  // Reset per-open transient UI state when switching month or product scope.
  useEffect(() => {
    if (!query) return;
    setSearch("");
    setStatusFilter("ALL");
    setSortBy("newest");
    setPage(1);
    setExpandedItem(null);
    setOrderDetailError(null);
    setCommissionDetailError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryMonth, queryProductId]);

  // Reset pagination whenever user switches tab or changes any filter/sort criteria.
  useEffect(() => {
    setPage(1);
    setExpandedItem(null);
  }, [activeCategory, queryDate, statusFilter, search, sortBy]);

  // Fetch active scope + prefetch sibling category tabs for accurate counts.
  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    setError(null);

    if (query.productId != null) {
      setProductData(null);
      setLoading(true);
      fetchManagerRevenueDrilldown({
        month: query.month,
        productId: query.productId,
      })
        .then((res) => {
          if (!cancelled) setProductData(res);
        })
        .catch((err) => {
          if (cancelled) return;
          const status = err?.response?.status;
          setError(
            status === 403
              ? "Bạn không có quyền truy xuất chi tiết đơn hàng."
              : status === 401
                ? "Phiên đăng nhập đã hết hạn."
                : "Không thể tải danh sách đơn hàng nguồn. Vui lòng thử lại.",
          );
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    const categoryKey = query.category || "ALL";
    const cachedMonth = monthCategoryCache[query.month] ?? {};
    const hasActiveCached = Boolean(cachedMonth[categoryKey]);

    if (!hasActiveCached) {
      setLoading(true);
    }

    const fetchActive = hasActiveCached
      ? Promise.resolve(cachedMonth[categoryKey])
      : fetchManagerRevenueDrilldown({
          month: query.month,
          category: categoryKey,
        }).then((res) => {
          if (!cancelled) {
            setMonthCategoryCache((prev) => ({
              ...prev,
              [query.month]: {
                ...(prev[query.month] ?? {}),
                [categoryKey]: res,
              },
            }));
          }
          return res;
        });

    fetchActive
      .then(() => {
        if (cancelled) return;
        const missingTabs = CATEGORY_TABS.map((t) => t.key).filter(
          (key) => key !== categoryKey && !cachedMonth[key],
        );
        if (missingTabs.length === 0) return;
        void Promise.allSettled(
          missingTabs.map((key) =>
            fetchManagerRevenueDrilldown({
              month: query.month,
              category: key,
            }).then((res) => ({ key, res })),
          ),
        ).then((results) => {
          if (cancelled) return;
          const updates: Record<string, ManagerRevenueDrilldown> = {};
          for (const outcome of results) {
            if (outcome.status === "fulfilled") {
              updates[outcome.value.key] = outcome.value.res;
            }
          }
          if (Object.keys(updates).length > 0) {
            setMonthCategoryCache((prev) => ({
              ...prev,
              [query.month]: {
                ...(prev[query.month] ?? {}),
                ...updates,
              },
            }));
          }
        });
      })
      .catch((err) => {
        if (cancelled) return;
        const status = err?.response?.status;
        setError(
          status === 403
            ? "Bạn không có quyền truy xuất chi tiết đơn hàng."
            : status === 401
              ? "Phiên đăng nhập đã hết hạn."
              : "Không thể tải danh sách đơn hàng nguồn. Vui lòng thử lại.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryMonth, queryProductId, activeCategory]);

  // Close Drawer on Escape
  useEffect(() => {
    if (!query) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [query, onClose]);

  const activeData = useMemo(() => {
    if (!query) return null;
    if (query.productId != null) return productData;
    return monthCategoryCache[query.month]?.[activeCategory ?? "ALL"] ?? null;
  }, [query, productData, monthCategoryCache, activeCategory]);

  // Available statuses derived dynamically from the active dataset.
  const availableStatuses = useMemo(() => {
    const set = new Set<string>();
    for (const item of activeData?.items ?? []) {
      if (item.status) set.add(item.status);
    }
    return Array.from(set).sort((a, b) =>
      getStatusMeta(a).label.localeCompare(getStatusMeta(b).label, "vi"),
    );
  }, [activeData]);

  // If the current status filter no longer exists in the newly selected tab, reset it safely.
  useEffect(() => {
    if (statusFilter !== "ALL" && availableStatuses.length > 0 && !availableStatuses.includes(statusFilter)) {
      setStatusFilter("ALL");
    }
  }, [availableStatuses, statusFilter]);

  // Dynamic category tab counts matching current date/status/search filters.
  const tabCounts = useMemo(() => {
    if (!query || query.productId != null) return {};
    const monthCache = monthCategoryCache[query.month] ?? {};
    const counts: Record<string, number | undefined> = {};
    for (const tab of CATEGORY_TABS) {
      const catData = monthCache[tab.key];
      if (!catData) {
        counts[tab.key] = undefined;
      } else {
        counts[tab.key] = filterRevenueItems(catData.items, {
          date: query.date,
          status: statusFilter,
          search,
        }).length;
      }
    }
    return counts;
  }, [query, monthCategoryCache, statusFilter, search]);

  // Filtered and sorted dataset for list, KPIs, and CSV export.
  const filteredSortedItems = useMemo(() => {
    return filterAndSortRevenueItems(activeData?.items ?? [], {
      date: query?.date,
      status: statusFilter,
      search,
      sortBy,
    });
  }, [activeData, query?.date, statusFilter, search, sortBy]);

  // Dynamic KPI metrics over filteredSortedItems.
  const kpiMetrics = useMemo(() => {
    let revenue = 0;
    let units = 0;
    const distinctKeys = new Set<string>();
    const storeKeys = new Set<string>();
    const commissionKeys = new Set<string>();
    const revenueByDay = new Map<string, number>();
    let maxOrder: RevenueSourceItem | null = null;

    for (const item of filteredSortedItems) {
      const amt = Number(item.contributionAmount) || 0;
      const qty = Number(item.quantity) || 0;
      revenue += amt;
      units += qty;

      const key = `${item.sourceType}:${item.referenceId}`;
      distinctKeys.add(key);
      if (item.sourceType === "ORDER") {
        storeKeys.add(key);
      } else {
        commissionKeys.add(key);
      }

      const dayIso = toReportingDateIso(item.createdAt);
      if (dayIso) {
        revenueByDay.set(dayIso, (revenueByDay.get(dayIso) ?? 0) + amt);
      }
      if (!maxOrder || amt > (Number(maxOrder.contributionAmount) || 0)) {
        maxOrder = item;
      }
    }

    const orderCount = distinctKeys.size;
    const aov = orderCount > 0 ? Math.round(revenue / orderCount) : 0;

    let peakDay: { date: string; revenue: number } | null = null;
    for (const [date, rev] of revenueByDay.entries()) {
      if (!peakDay || rev > peakDay.revenue) {
        peakDay = { date, revenue: rev };
      }
    }

    const monthAllBaseline =
      (query?.month ? monthCategoryCache[query.month]?.ALL?.totalRevenue : undefined) ??
      monthTotalRevenue ??
      0;
    const sharePercent =
      monthAllBaseline > 0
        ? Math.min(100, Number(((revenue / monthAllBaseline) * 100).toFixed(1)))
        : 0;

    return {
      revenue,
      units,
      orderCount,
      storeCount: storeKeys.size,
      commissionCount: commissionKeys.size,
      aov,
      peakDay,
      maxOrder,
      sharePercent,
      hasMonthBaseline: monthAllBaseline > 0,
    };
  }, [filteredSortedItems, monthCategoryCache, monthTotalRevenue, query?.month]);

  // Pagination slice
  const totalCount = filteredSortedItems.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE;
  const endIdx = Math.min(startIdx + PAGE_SIZE, totalCount);
  const pagedItems = useMemo(
    () => filteredSortedItems.slice(startIdx, endIdx),
    [filteredSortedItems, startIdx, endIdx],
  );

  const hasActiveFilters = Boolean(
    query?.date ||
      statusFilter !== "ALL" ||
      search.trim() ||
      query?.productId != null,
  );

  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    if (!query) return;
    if (query.date || query.productId != null) {
      onChangeQuery({
        month: query.month,
        category: query.productId != null ? "ALL" : query.category || "ALL",
        titleHint: query.productId != null ? "Tổng doanh thu" : query.titleHint,
      });
    }
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    setExpandedItem(null);
    listContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportCsv = () => {
    if (!query || filteredSortedItems.length === 0) return;
    const csv = buildRevenueCsv(filteredSortedItems, orderDetails, commissionDetails);
    const scopeSlug =
      query.productId != null
        ? `sp-${query.productId}`
        : (activeCategory ?? "ALL").toLowerCase();
    const datePart = query.date ? `_${query.date}` : "";
    downloadRevenueCsv(csv, `doanh-thu_${query.month}_${scopeSlug}${datePart}.csv`);
  };

  const toggleItemDetail = async (item: RevenueSourceItem) => {
    const id = item.referenceId;
    if (expandedItem?.sourceType === item.sourceType && expandedItem.id === id) {
      setExpandedItem(null);
      setOrderDetailError(null);
      setCommissionDetailError(null);
      return;
    }

    setExpandedItem({ sourceType: item.sourceType, id });
    setOrderDetailError(null);
    setCommissionDetailError(null);

    if (item.sourceType === "ORDER") {
      if (orderDetails[id]) return;
      setLoadingOrderId(id);
      try {
        const detail = await fetchManagerOrderAuditDetail(id);
        setOrderDetails((prev) => ({ ...prev, [id]: detail }));
      } catch {
        setOrderDetailError(`Không thể tải chi tiết đơn hàng #${id}`);
      } finally {
        setLoadingOrderId(null);
      }
      return;
    }

    if (commissionDetails[id]) return;
    setLoadingCommissionId(id);
    try {
      const response = await getManagementCommission(id);
      if (response?.data) {
        setCommissionDetails((prev) => ({ ...prev, [id]: response.data }));
      } else {
        setCommissionDetailError(`Không tìm thấy chi tiết yêu cầu thiết kế COM-${id}`);
      }
    } catch {
      setCommissionDetailError(`Không thể tải chi tiết yêu cầu thiết kế COM-${id}`);
    } finally {
      setLoadingCommissionId(null);
    }
  };

  if (!query) return null;

  const headerTitle = query.date
    ? `Doanh thu ngày ${formatShortDateLabel(query.date, true)}`
    : activeData?.scopeLabel || query.titleHint || "Chi tiết nguồn doanh thu";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 font-sans"
      role="dialog"
      aria-modal="true"
      aria-label="Đối soát nguồn doanh thu"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-3xl flex-col border-l-2 border-black bg-white shadow-[-6px_0_0_0_#000]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ZONE 1: Header + 3 Dynamic KPI Cards + Tabs & Filter Toolbar */}
        <div className="shrink-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b-2 border-black bg-primary/20 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wider">
                <span className="inline-flex items-center gap-1 border border-black bg-primary px-2 py-0.5 text-black">
                  <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  Đối soát doanh thu
                </span>
                <span className="text-neutral-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-black tabular-nums">Tháng {query.month}</span>
                {query.date && (
                  <>
                    <span className="text-neutral-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="border border-black bg-white px-2 py-0.5 text-black tabular-nums">
                      Ngày {formatShortDateLabel(query.date)}
                    </span>
                  </>
                )}
                {query.productId != null && (
                  <>
                    <span className="text-neutral-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="border border-black bg-white px-2 py-0.5 font-mono text-black">
                      SP #{query.productId}
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1.5 truncate text-lg font-black uppercase tracking-tight text-black">
                {headerTitle}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={loading || filteredSortedItems.length === 0}
                title="Xuất toàn bộ dữ liệu đang lọc ra file CSV (mở được bằng Excel)"
                className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-primary px-3 py-1.5 text-xs font-black uppercase tracking-wide text-black shadow-[2px_2px_0_0_#000] transition-all hover:-translate-y-0.5 hover:bg-primary-dark active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Xuất CSV
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary cursor-pointer p-2! shadow-[2px_2px_0_0_#000]"
                aria-label="Đóng bảng đối soát (Esc)"
                title="Đóng (Esc)"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 3 Dynamic KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-2.5 border-b border-neutral-200 bg-neutral-50 px-5 py-3.5 sm:grid-cols-3 sm:px-6">
            {/* KPI 1: Revenue */}
            <div className="border-2 border-black bg-white px-3.5 py-2.5 shadow-[2px_2px_0_0_#000]">
              <p className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                Doanh thu đối soát
              </p>
              <p className="mt-0.5 text-base font-black text-primary-ink tabular-nums sm:text-lg">
                {loading && !activeData ? "…" : formatPrice(kpiMetrics.revenue)}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-neutral-600 tabular-nums">
                {loading && !activeData
                  ? "Đang tính..."
                  : kpiMetrics.hasMonthBaseline
                    ? `${kpiMetrics.sharePercent}% tổng tháng`
                    : "Theo bộ lọc hiện tại"}
              </p>
            </div>

            {/* KPI 2: Orders & Units */}
            <div className="border-2 border-black bg-white px-3.5 py-2.5 shadow-[2px_2px_0_0_#000]">
              <p className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                Số đơn &amp; Đơn vị bán
              </p>
              <p className="mt-0.5 text-base font-black text-neutral-950 tabular-nums sm:text-lg">
                {loading && !activeData
                  ? "…"
                  : `${kpiMetrics.orderCount.toLocaleString("vi-VN")} đơn · ${kpiMetrics.units.toLocaleString("vi-VN")} đv`}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-neutral-600 tabular-nums">
                {loading && !activeData
                  ? "Đang phân tách..."
                  : `${kpiMetrics.storeCount} Store · ${kpiMetrics.commissionCount} Commission`}
              </p>
            </div>

            {/* KPI 3: AOV & Peak */}
            <div className="border-2 border-black bg-white px-3.5 py-2.5 shadow-[2px_2px_0_0_#000]">
              <p className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                Trung bình / Đơn (AOV)
              </p>
              <p className="mt-0.5 text-base font-black text-neutral-950 tabular-nums sm:text-lg">
                {loading && !activeData ? "…" : formatPrice(kpiMetrics.aov)}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-semibold text-neutral-600 tabular-nums">
                {loading && !activeData
                  ? "Đang tính..."
                  : query.date && kpiMetrics.maxOrder
                    ? `Lớn nhất: ${formatPrice(kpiMetrics.maxOrder.contributionAmount)}`
                    : kpiMetrics.peakDay
                      ? `Đỉnh ${formatShortDateLabel(kpiMetrics.peakDay.date)}: ${formatPrice(kpiMetrics.peakDay.revenue)}`
                      : "Chưa có dữ liệu đỉnh"}
              </p>
            </div>
          </div>

          {/* Category Tabs & Filter/Sort Toolbar */}
          <div className="space-y-2.5 border-b-2 border-black bg-white px-5 py-3 sm:px-6">
            {query.productId != null ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-neutral-600">
                  Đang xem lịch sử bán của sản phẩm{" "}
                  <strong className="font-mono font-bold text-black">
                    #{query.productId}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeQuery({
                      month: query.month,
                      category: "ALL",
                      date: query.date,
                      titleHint: "Tổng doanh thu",
                    })
                  }
                  className="btn-secondary cursor-pointer px-2.5 py-1 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
                >
                  Xem toàn bộ đơn tháng {query.month}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_TABS.map((tab) => {
                  const isActive = activeCategory === tab.key;
                  const count = tabCounts[tab.key];
                  const isEmpty = !isActive && count === 0;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        onChangeQuery({
                          month: query.month,
                          category: tab.key,
                          date: query.date,
                          titleHint: tab.label,
                        })
                      }
                      className={`inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                        isActive
                          ? "border-2 border-black bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                          : isEmpty
                            ? "border-neutral-300 bg-neutral-50 text-neutral-400 opacity-50 hover:opacity-80"
                            : "border-neutral-300 bg-white text-neutral-800 hover:border-black hover:bg-[#F7FAF7]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-xs px-1 py-0.2 text-[10px] font-bold tabular-nums ${
                          isActive
                            ? "bg-black/10 text-black"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {count !== undefined ? count : "…"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search + Status Filter + Sort Controls */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm mã đơn (#75, COM-22), khách hàng, email, sản phẩm..."
                  className="w-full border border-neutral-300 bg-neutral-50 py-1.5 pl-8 pr-8 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-0.5 text-neutral-500 hover:text-red-600"
                    aria-label="Xóa từ khóa tìm kiếm"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="relative flex items-center">
                  <Filter
                    className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-500"
                    aria-hidden="true"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Lọc theo trạng thái"
                    className="cursor-pointer border border-neutral-300 bg-white py-1.5 pl-8 pr-6 text-xs font-semibold text-neutral-800 focus:border-black focus:outline-none"
                  >
                    <option value="ALL">Tất cả trạng thái</option>
                    {availableStatuses.map((status) => (
                      <option key={status} value={status}>
                        {getStatusMeta(status).label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="relative flex items-center">
                  <ArrowUpDown
                    className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-500"
                    aria-hidden="true"
                  />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as RevenueSortOption)}
                    aria-label="Sắp xếp giao dịch"
                    className="cursor-pointer border border-neutral-300 bg-white py-1.5 pl-8 pr-6 text-xs font-semibold text-neutral-800 focus:border-black focus:outline-none"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                <span className="font-bold uppercase tracking-wide text-neutral-500">
                  Đang lọc:
                </span>
                {query.date && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeQuery({
                        month: query.month,
                        category: query.productId != null ? undefined : activeCategory ?? "ALL",
                        productId: query.productId,
                        titleHint:
                          query.productId != null
                            ? activeData?.scopeLabel
                            : CATEGORY_TABS.find((t) => t.key === activeCategory)?.label ??
                              "Tổng doanh thu",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 border border-black bg-[#F7FAF7] px-2 py-0.5 font-bold text-black hover:bg-primary/25"
                  >
                    <span>Ngày: {formatShortDateLabel(query.date)}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {statusFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("ALL")}
                    className="inline-flex cursor-pointer items-center gap-1 border border-black bg-[#F7FAF7] px-2 py-0.5 font-bold text-black hover:bg-primary/25"
                  >
                    <span>Trạng thái: {getStatusMeta(statusFilter).label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="inline-flex cursor-pointer items-center gap-1 border border-black bg-[#F7FAF7] px-2 py-0.5 font-bold text-black hover:bg-primary/25"
                  >
                    <span>Từ khóa: &ldquo;{search.trim()}&rdquo;</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {query.productId != null && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeQuery({
                        month: query.month,
                        category: "ALL",
                        date: query.date,
                        titleHint: "Tổng doanh thu",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 border border-black bg-[#F7FAF7] px-2 py-0.5 font-bold text-black hover:bg-primary/25"
                  >
                    <span>Sản phẩm: #{query.productId}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-red-700 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Xóa bộ lọc
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ZONE 2: Scrollable Compact 2-Line List */}
        <div ref={listContainerRef} className="flex-1 overflow-y-auto bg-neutral-50">
          {loading && !activeData ? (
            <div className="divide-y divide-neutral-200 border-b border-neutral-200 bg-white">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex animate-pulse items-stretch">
                  <div className="w-1 shrink-0 bg-neutral-200" />
                  <div className="flex flex-1 items-center justify-between gap-4 px-4 py-3 sm:px-5">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="h-5 w-16 bg-neutral-200" />
                        <div className="h-4 w-48 bg-neutral-200" />
                      </div>
                      <div className="h-3.5 w-64 bg-neutral-100" />
                    </div>
                    <div className="space-y-2 text-right">
                      <div className="ml-auto h-5 w-24 bg-neutral-200" />
                      <div className="ml-auto h-3.5 w-16 bg-neutral-100" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="m-5 flex flex-col items-center justify-center border-2 border-black bg-[#fee2e2] p-8 text-center shadow-[4px_4px_0_0_#000]">
              <AlertCircle className="h-7 w-7 text-red-700" aria-hidden="true" />
              <p className="mt-2 text-xs font-black uppercase text-black">{error}</p>
            </div>
          ) : pagedItems.length === 0 ? (
            <div className="m-5 flex flex-col items-center justify-center border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
              <ReceiptText className="h-8 w-8 text-neutral-400" aria-hidden="true" />
              <p className="mt-3 text-xs font-black uppercase tracking-wide text-black">
                {hasActiveFilters
                  ? "Không có giao dịch nào khớp với bộ lọc hiện tại"
                  : "Chưa có giao dịch đóng góp vào mục này trong kỳ báo cáo"}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-500">
                Các đơn ở trạng thái Chờ thanh toán, Hủy, Giao thất bại hoặc Hoàn tiền không được tính vào doanh thu.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="btn-secondary mt-4 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 border-b border-neutral-200 bg-white">
              {pagedItems.map((item, index) => {
                const isOrder = item.sourceType === "ORDER";
                const isExpanded =
                  expandedItem?.sourceType === item.sourceType &&
                  expandedItem.id === item.referenceId;
                const detail = isOrder ? orderDetails[item.referenceId] : undefined;
                const commissionDetail = !isOrder
                  ? commissionDetails[item.referenceId]
                  : undefined;
                const isLoadingDetail = isOrder
                  ? loadingOrderId === item.referenceId
                  : loadingCommissionId === item.referenceId;
                const statusMeta = getStatusMeta(item.status);
                const accentColor = resolveAccentBarColor(item.category);
                const categoryShort = resolveCategoryLabel(item.category);
                const customerText = formatCustomerDisplay(
                  item.customerName,
                  item.customerEmail,
                );
                const hasOrderTotalDiff =
                  Math.abs((item.orderTotalAmount ?? 0) - (item.contributionAmount ?? 0)) > 1;

                const orderRoute = staffOrderPath(item.referenceId);
                const canOpenOrderPage =
                  isOrder && canAccess(user?.role, orderRoute);
                const commissionRoute = `${ROUTES.manager.commissions}?commissionId=${item.referenceId}`;
                const canOpenCommissionPage =
                  !isOrder && canAccess(user?.role, ROUTES.manager.commissions);

                return (
                  <div
                    key={`${item.sourceType}-${item.referenceId}-${item.productId ?? "all"}-${index}`}
                    className={`group relative transition-colors duration-100 ${
                      isExpanded ? "bg-[#F7FAF7]" : "bg-white hover:bg-[#F7FAF7]"
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() => toggleItemDetail(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleItemDetail(item);
                        }
                      }}
                      className="flex cursor-pointer items-stretch focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
                    >
                      {/* 4px Left Category Accent Bar */}
                      <div
                        className="w-1 shrink-0"
                        style={{ backgroundColor: accentColor }}
                        aria-hidden="true"
                      />

                      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
                        {/* Left Column: Compact 2 Lines */}
                        <div className="min-w-0 flex-1 space-y-1">
                          {/* Line 1: Ref Code · Product Name */}
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`inline-flex w-[70px] shrink-0 items-center justify-center rounded-xs px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-tight ${
                                isOrder
                                  ? "bg-neutral-900 text-white"
                                  : "bg-[#1f432b] text-white"
                              }`}
                            >
                              {item.referenceCode}
                            </span>
                            <p
                              className="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-900"
                              title={item.itemName}
                            >
                              {item.itemName}
                            </p>
                          </div>

                          {/* Line 2: Category · Customer · Timestamp */}
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-neutral-500">
                            <span className="font-semibold text-neutral-700">
                              {categoryShort}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="max-w-[260px] truncate text-neutral-600" title={customerText}>
                              {customerText}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-neutral-500">
                              {formatDateTimeCompact(item.createdAt)}
                            </span>
                          </div>
                        </div>

                        {/* Right Column: Status + Amount (focus) + Units + Toggle */}
                        <div className="flex shrink-0 items-center justify-between gap-4 pl-[78px] sm:flex-col sm:items-end sm:gap-1 sm:pl-0">
                          <div className="flex items-center gap-2.5 sm:justify-end">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                                aria-hidden="true"
                              />
                              <span className={statusMeta.textClass}>{statusMeta.label}</span>
                            </span>
                            <span className="text-base font-bold text-neutral-950 tabular-nums sm:text-lg">
                              {formatPrice(item.contributionAmount)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 text-xs text-neutral-500">
                            <span className="tabular-nums">
                              {item.quantity.toLocaleString("vi-VN")} đv
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-xs border border-neutral-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-800 group-hover:border-black">
                              {isExpanded ? (
                                <>
                                  Thu gọn
                                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  Chi tiết
                                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Expanded Financial Breakdown */}
                    {isExpanded && (
                      <div className="flex items-stretch border-t border-neutral-200 bg-[#F7FAF7]">
                        <div
                          className="w-1 shrink-0"
                          style={{ backgroundColor: accentColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 px-4 py-3.5 text-xs sm:px-5">
                          {isOrder ? (
                            isLoadingDetail ? (
                              <div className="flex items-center gap-2 py-2 font-medium text-neutral-600">
                                <Loader2 className="h-4 w-4 animate-spin text-primary-ink" aria-hidden="true" />
                                <span>Đang tải chi tiết hóa đơn {item.referenceCode}...</span>
                              </div>
                            ) : orderDetailError && !detail ? (
                              <p className="font-semibold text-red-700">{orderDetailError}</p>
                            ) : detail ? (
                              <div className="space-y-3">
                                {/* Payment & Audit Header */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border border-neutral-300 bg-white px-3 py-2">
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-neutral-600">
                                    <span>
                                      Mã SePay:{" "}
                                      <strong className="font-mono font-bold text-neutral-900">
                                        {detail.paymentCode || "—"}
                                      </strong>
                                    </span>
                                    {detail.paymentGateway && (
                                      <span>
                                        Cổng:{" "}
                                        <strong className="font-semibold text-neutral-900">
                                          {GATEWAY_LABELS[detail.paymentGateway.toUpperCase()] ??
                                            detail.paymentGateway}
                                        </strong>
                                      </span>
                                    )}
                                    {detail.paidAt && (
                                      <span>
                                        Thanh toán:{" "}
                                        <strong className="font-semibold text-neutral-900 tabular-nums">
                                          {formatDateTimeCompact(detail.paidAt)}
                                        </strong>
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {detail.paymentStatus && (
                                      <span
                                        className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                          getStatusMeta(detail.paymentStatus).badgeClass
                                        }`}
                                      >
                                        {getStatusMeta(detail.paymentStatus).label}
                                      </span>
                                    )}
                                    {canOpenOrderPage && (
                                      <Link
                                        href={orderRoute}
                                        className="inline-flex items-center gap-1 border border-black bg-white px-2 py-0.5 text-[11px] font-bold text-black hover:bg-primary/25"
                                      >
                                        Mở trang chi tiết
                                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                      </Link>
                                    )}
                                  </div>
                                </div>

                                {/* Order Line Items Table */}
                                <div className="overflow-x-auto border border-neutral-300 bg-white">
                                  <table className="w-full text-left text-xs">
                                    <thead className="border-b border-neutral-200 bg-neutral-100 text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                                      <tr>
                                        <th className="px-3 py-2">Sản phẩm trong đơn</th>
                                        <th className="px-3 py-2">Danh mục</th>
                                        <th className="px-3 py-2 text-right">SL</th>
                                        <th className="px-3 py-2 text-right">Đơn giá</th>
                                        <th className="px-3 py-2 text-right">Thành tiền</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-200">
                                      {detail.items.map((line) => {
                                        const isHighlighted =
                                          (query.productId != null && line.productId === query.productId) ||
                                          (query.productId == null &&
                                            activeCategory != null &&
                                            activeCategory !== "ALL" &&
                                            line.category === activeCategory);
                                        return (
                                          <tr
                                            key={line.orderItemId}
                                            className={isHighlighted ? "bg-primary/15" : undefined}
                                          >
                                            <td className="px-3 py-2 font-semibold text-neutral-900">
                                              {line.productName}
                                              {isHighlighted && (
                                                <span className="ml-1.5 border border-black bg-primary px-1.5 py-0.2 text-[9px] font-black uppercase text-black">
                                                  Đang lọc
                                                </span>
                                              )}
                                            </td>
                                            <td className="px-3 py-2 text-neutral-600">
                                              {resolveCategoryLabel(line.category)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-semibold tabular-nums text-neutral-900">
                                              {line.quantity}
                                            </td>
                                            <td className="px-3 py-2 text-right tabular-nums text-neutral-600">
                                              {formatPrice(line.unitPrice)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-bold tabular-nums text-neutral-950">
                                              {formatPrice(line.subtotal)}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>

                                {/* Financial Breakdown Box */}
                                <OrderFinancialSummary
                                  detail={detail}
                                  recognizedAmount={item.contributionAmount}
                                  showItemVsOrderNote={
                                    hasOrderTotalDiff && query.productId == null && activeCategory !== "ALL"
                                  }
                                />
                              </div>
                            ) : null
                          ) : isLoadingDetail ? (
                            <div className="flex items-center gap-2 py-2 font-medium text-neutral-600">
                              <Loader2 className="h-4 w-4 animate-spin text-primary-ink" aria-hidden="true" />
                              <span>Đang tải chi tiết yêu cầu thiết kế {item.referenceCode}...</span>
                            </div>
                          ) : commissionDetailError && !commissionDetail ? (
                            <p className="font-semibold text-red-700">{commissionDetailError}</p>
                          ) : commissionDetail ? (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border border-neutral-300 bg-white px-3 py-2">
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-neutral-600">
                                  <span>
                                    Mã SePay:{" "}
                                    <strong className="font-mono font-bold text-neutral-900">
                                      {commissionDetail.activePaymentCode || "—"}
                                    </strong>
                                  </span>
                                  <span>
                                    Nhân viên:{" "}
                                    <strong className="font-semibold text-neutral-900">
                                      {commissionDetail.assignedStaffName || "Chưa gán"}
                                    </strong>
                                  </span>
                                  <span>
                                    Họa sĩ:{" "}
                                    <strong className="font-semibold text-neutral-900">
                                      {commissionDetail.assignedDesignerName || "Chưa phân công"}
                                    </strong>
                                  </span>
                                </div>

                                {canOpenCommissionPage && (
                                  <Link
                                    href={commissionRoute}
                                    className="inline-flex items-center gap-1 border border-black bg-white px-2 py-0.5 text-[11px] font-bold text-black hover:bg-primary/25"
                                  >
                                    Mở trang chi tiết
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </Link>
                                )}
                              </div>

                              <div className="border border-neutral-300 bg-white px-3 py-2.5">
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                  <div>
                                    <p className="text-[10px] font-bold uppercase text-neutral-500">Gói áp dụng</p>
                                    <p className="font-bold text-neutral-900">{commissionDetail.tierCode || "CUSTOM"}</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold uppercase text-neutral-500">Ma trận LED</p>
                                    <p className="font-bold text-neutral-900">
                                      {commissionDetail.targetMatrixDimensions || "—"}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold uppercase text-neutral-500">Lượt chỉnh sửa</p>
                                    <p className="font-bold text-neutral-900 tabular-nums">
                                      {commissionDetail.revisionsUsed ?? 0} / {commissionDetail.maxRevisions ?? 0}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold uppercase text-neutral-500">Bản nháp nộp</p>
                                    <p className="font-bold text-neutral-900 tabular-nums">
                                      {commissionDetail.submissions?.length ?? 0} phiên bản
                                    </p>
                                  </div>
                                </div>
                                {commissionDetail.description && (
                                  <p className="mt-2 border-t border-neutral-200 pt-2 text-[11px] text-neutral-600">
                                    <strong className="font-bold text-neutral-900">Mô tả:</strong>{" "}
                                    {commissionDetail.description}
                                  </p>
                                )}
                              </div>

                              {/* Commission Financial Breakdown */}
                              <div className="border border-neutral-300 bg-white px-3 py-2.5 space-y-1.5 tabular-nums">
                                <div className="flex items-center justify-between text-neutral-600">
                                  <span>Chi phí thiết kế ban đầu</span>
                                  <strong className="font-semibold text-neutral-900">
                                    {formatPrice(commissionDetail.initialPrice ?? item.contributionAmount)}
                                  </strong>
                                </div>
                                {(commissionDetail.extraRevisionFee ?? 0) > 0 && (
                                  <div className="flex items-center justify-between text-neutral-600">
                                    <span>
                                      Phụ phí chỉnh sửa 10%{" "}
                                      <span className="text-[11px] text-neutral-500">
                                        (
                                        {commissionDetail.status === "AWAITING_EXTRA_PAYMENT"
                                          ? "chờ khách thanh toán, chưa cộng vào doanh thu"
                                          : "đã xác nhận thanh toán"}
                                        )
                                      </span>
                                    </span>
                                    <strong className="font-semibold text-amber-800">
                                      +{formatPrice(commissionDetail.extraRevisionFee ?? 0)}
                                    </strong>
                                  </div>
                                )}
                                <div className="flex items-center justify-between border-t border-neutral-200 pt-1.5 text-neutral-950">
                                  <span className="font-bold">Tổng doanh thu ghi nhận</span>
                                  <strong className="text-sm font-black text-primary-ink">
                                    {formatPrice(item.contributionAmount)}
                                  </strong>
                                </div>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ZONE 3: Sticky Pagination Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t-2 border-black bg-white px-5 py-3 text-xs sm:px-6">
          <span className="font-semibold text-neutral-600 tabular-nums">
            {totalCount === 0
              ? "Không có giao dịch nào"
              : `Hiển thị ${startIdx + 1}–${endIdx} trên ${totalCount.toLocaleString("vi-VN")} giao dịch`}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              disabled={safePage <= 1 || loading}
              className="inline-flex cursor-pointer items-center gap-1 border border-black bg-white px-2.5 py-1 text-xs font-bold text-black transition-colors hover:bg-[#F7FAF7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Trước
            </button>
            <span className="min-w-[54px] text-center font-bold text-neutral-900 tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => handlePageChange(safePage + 1)}
              disabled={safePage >= totalPages || loading}
              className="inline-flex cursor-pointer items-center gap-1 border border-black bg-white px-2.5 py-1 text-xs font-bold text-black transition-colors hover:bg-[#F7FAF7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sau
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderFinancialSummary({
  detail,
  recognizedAmount,
  showItemVsOrderNote,
}: {
  detail: ManagerOrderAuditDetail;
  recognizedAmount: number;
  showItemVsOrderNote: boolean;
}) {
  const subtotal = Number(detail.subtotal) || 0;
  const shippingFee = Number(detail.shippingFee) || 0;
  const totalAmount = Number(detail.totalAmount) || 0;
  const diff = totalAmount - (subtotal + shippingFee);
  const hasDeduction = diff < -1;
  const isShippingExcludedFromCat =
    showItemVsOrderNote && Math.abs(totalAmount - recognizedAmount) > 1;

  return (
    <div className="space-y-1.5 border border-neutral-300 bg-white px-3 py-2.5 tabular-nums">
      <div className="flex items-center justify-between text-neutral-600">
        <span>Tạm tính sản phẩm</span>
        <strong className="font-semibold text-neutral-900">{formatPrice(subtotal)}</strong>
      </div>
      {shippingFee > 0 && (
        <div className="flex items-center justify-between text-neutral-600">
          <span>
            Phí vận chuyển Ahamove{" "}
            {isShippingExcludedFromCat && (
              <span className="text-[11px] text-neutral-500">
                (không tính vào doanh thu dòng sản phẩm)
              </span>
            )}
          </span>
          <strong className="font-semibold text-neutral-900">{formatPrice(shippingFee)}</strong>
        </div>
      )}
      {hasDeduction && (
        <div className="flex items-center justify-between text-neutral-600">
          <span>Khấu trừ nâng cấp gói / giảm giá</span>
          <strong className="font-semibold text-emerald-700">
            -{formatPrice(Math.abs(diff))}
          </strong>
        </div>
      )}
      <div className="flex items-center justify-between border-t border-neutral-200 pt-1.5 text-neutral-950">
        <span className="font-bold">
          {isShippingExcludedFromCat ? "Doanh thu dòng đang lọc (Tổng đơn)" : "Tổng doanh thu ghi nhận"}
        </span>
        <strong className="text-sm font-black text-primary-ink">
          {isShippingExcludedFromCat
            ? `${formatPrice(recognizedAmount)} (${formatPrice(totalAmount)})`
            : formatPrice(totalAmount)}
        </strong>
      </div>
    </div>
  );
}
