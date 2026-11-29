"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, Search, SlidersHorizontal, X } from "lucide-react";
import CommissionPagination from "@/features/commission/components/CommissionPagination";
import {
  describeMonitoringError,
  type EndpointListPage,
  type EndpointListQuery,
  type EndpointMetricsItem,
  type EndpointRangeFilterKey,
  type EndpointRangeFilters,
  type EndpointSortColumn,
} from "@/lib/api/monitoring";
import {
  TONE_BADGE,
  TONE_TEXT,
  errorRateTone,
  formatCount,
  formatLatency,
  formatPerMinute,
  formatRate,
  latencyTone,
} from "../format";
import { ErrorBanner, MethodBadge } from "./MonitoringUi";

const PAGE_SIZE = 10;
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

type Column = {
  key: EndpointSortColumn;
  label: string;
  title?: string;
  width?: string;
  render: (item: EndpointMetricsItem) => ReactNode;
};

const COLUMNS: Column[] = [
  { key: "count", label: "Lượt gọi", width: "w-[100px]", render: (i) => <strong className="font-black">{formatCount(i.count)}</strong> },
  { key: "requestsPerMinute", label: "/phút", title: "Lượt gọi mỗi phút", width: "w-[88px]", render: (i) => formatPerMinute(i.requestsPerMinute).replace("/phút", "") },
  { key: "avgLatencyMs", label: "TB", title: "Độ trễ trung bình", width: "w-[84px]", render: (i) => formatLatency(i.avgLatencyMs) },
  { key: "p50LatencyMs", label: "p50", width: "w-[84px]", render: (i) => formatLatency(i.p50LatencyMs) },
  {
    key: "p95LatencyMs",
    label: "p95",
    width: "w-[84px]",
    render: (i) => <strong className={`font-black ${TONE_TEXT[latencyTone(i.p95LatencyMs)]}`}>{formatLatency(i.p95LatencyMs)}</strong>,
  },
  { key: "p99LatencyMs", label: "p99", width: "w-[84px]", render: (i) => formatLatency(i.p99LatencyMs) },
  { key: "maxLatencyMs", label: "Tối đa", width: "w-[84px]", render: (i) => formatLatency(i.maxLatencyMs) },
  {
    key: "clientErrors",
    label: "4xx",
    title: "Yêu cầu bị từ chối: dữ liệu sai, chưa đăng nhập, không có quyền, không tìm thấy",
    width: "w-[64px]",
    render: (i) => <span className="text-text-muted">{formatCount(i.clientErrors)}</span>,
  },
  {
    key: "serverErrors",
    label: "5xx",
    title: "Lỗi máy chủ",
    width: "w-[64px]",
    render: (i) => <strong className={i.serverErrors > 0 ? "font-black text-red-700" : "text-text-muted"}>{formatCount(i.serverErrors)}</strong>,
  },
  {
    key: "errorRate",
    label: "Tỉ lệ lỗi",
    title: "Lỗi 5xx trên tổng lượt gọi",
    width: "w-[92px]",
    render: (i) => (
      <span className={`inline-flex border border-black px-1.5 py-0.5 text-[11px] font-black ${TONE_BADGE[errorRateTone(i.errorRate)]}`}>
        {formatRate(i.errorRate)}
      </span>
    ),
  },
];

/** Min/max filter fields. `scale` converts the typed value to the API unit (error rate is typed in %). */
const RANGE_FIELDS: { key: EndpointRangeFilterKey; label: string; unit: string; scale?: number }[] = [
  { key: "Count", label: "Lượt gọi", unit: "" },
  { key: "RequestsPerMinute", label: "Lượt/phút", unit: "" },
  { key: "AvgLatencyMs", label: "Độ trễ TB", unit: "ms" },
  { key: "P50LatencyMs", label: "p50", unit: "ms" },
  { key: "P95LatencyMs", label: "p95", unit: "ms" },
  { key: "P99LatencyMs", label: "p99", unit: "ms" },
  { key: "MaxLatencyMs", label: "Tối đa", unit: "ms" },
  { key: "ClientErrors", label: "4xx", unit: "" },
  { key: "ServerErrors", label: "5xx", unit: "" },
  { key: "ErrorRate", label: "Tỉ lệ lỗi", unit: "%", scale: 0.01 },
];

type RangeDraft = Partial<Record<EndpointRangeFilterKey, { min: string; max: string }>>;

function draftToRanges(draft: RangeDraft): EndpointRangeFilters {
  const ranges: EndpointRangeFilters = {};
  for (const field of RANGE_FIELDS) {
    const entry = draft[field.key];
    const toNumber = (text?: string) => {
      if (!text || text.trim() === "") return undefined;
      const n = Number(text.replace(",", "."));
      return Number.isFinite(n) ? n * (field.scale ?? 1) : undefined;
    };
    const min = toNumber(entry?.min);
    const max = toNumber(entry?.max);
    if (min != null || max != null) ranges[field.key] = { min, max };
  }
  return ranges;
}

/**
 * Full endpoint metrics table (MON-05 live / MON-06 history): search by route, method chips, min/max
 * filters per column, sortable headers and server-side paging.
 */
export default function EndpointMetricsTable({
  fetchPage,
  reloadSignal = 0,
  onSelect,
  selectLabel,
  selectedKey,
}: {
  /** Loads one page; a new function identity (e.g. another window or range) reloads from page 0. */
  fetchPage: (query: EndpointListQuery) => Promise<EndpointListPage>;
  /** Bump to reload the current page without resetting it (e.g. live polling). */
  reloadSignal?: number;
  onSelect?: (item: EndpointMetricsItem) => void;
  selectLabel?: string;
  /** "METHOD uri" of the row currently selected by `onSelect`, highlighted in the table. */
  selectedKey?: string | null;
}) {
  const [page, setPage] = useState(0);
  const [sortBy, setSortBy] = useState<EndpointSortColumn>("p95LatencyMs");
  const [sortDirection, setSortDirection] = useState<"ASC" | "DESC">("DESC");
  const [methods, setMethods] = useState<string[]>([]);
  const [uriInput, setUriInput] = useState("");
  const [uri, setUri] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [rangeDraft, setRangeDraft] = useState<RangeDraft>({});
  const [ranges, setRanges] = useState<EndpointRangeFilters>({});
  const [rangeError, setRangeError] = useState("");
  const [result, setResult] = useState<EndpointListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  // Debounce the route search so each keystroke does not hit the API.
  useEffect(() => {
    const timer = globalThis.setTimeout(() => {
      setUri(uriInput.trim());
      setPage(0);
    }, 350);
    return () => globalThis.clearTimeout(timer);
  }, [uriInput]);

  // A different window/range starts again from the first page.
  useEffect(() => {
    setPage(0);
  }, [fetchPage]);

  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    fetchPage({ page, size: PAGE_SIZE, sortBy, sortDirection, methods, uri, ranges })
      .then((next) => {
        if (id !== requestId.current) return;
        setResult(next);
        setError("");
      })
      .catch((err) => {
        if (id !== requestId.current) return;
        setError(describeMonitoringError(err, "Không thể tải danh sách endpoint."));
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [fetchPage, page, sortBy, sortDirection, methods, uri, ranges, reloadSignal]);

  const toggleSort = (column: EndpointSortColumn) => {
    if (sortBy === column) {
      setSortDirection((d) => (d === "DESC" ? "ASC" : "DESC"));
    } else {
      setSortBy(column);
      // Text columns read naturally A→Z; numbers read highest first.
      setSortDirection(column === "uri" || column === "method" ? "ASC" : "DESC");
    }
    setPage(0);
  };

  const toggleMethod = (method: string) => {
    setMethods((current) => (current.includes(method) ? current.filter((m) => m !== method) : [...current, method]));
    setPage(0);
  };

  const applyRanges = () => {
    const next = draftToRanges(rangeDraft);
    // Catch reversed ranges here so the request is never sent (the API would reject it with 400).
    const reversed = RANGE_FIELDS.filter((f) => {
      const r = next[f.key];
      return r?.min != null && r?.max != null && r.min > r.max;
    });
    if (reversed.length > 0) {
      setRangeError(`Giá trị "Từ" phải nhỏ hơn hoặc bằng "Đến": ${reversed.map((f) => f.label).join(", ")}.`);
      return;
    }
    setRangeError("");
    setRanges(next);
    setPage(0);
  };

  const clearAll = () => {
    setMethods([]);
    setUriInput("");
    setRangeDraft({});
    setRanges({});
    setRangeError("");
    setPage(0);
  };

  const activeRangeCount = Object.keys(ranges).length;
  const hasAnyFilter = methods.length > 0 || uri !== "" || activeRangeCount > 0;
  const items = result?.items ?? [];
  const meta = result?.meta;
  const initialLoading = loading && !result;

  const sortIcon = (column: EndpointSortColumn) =>
    sortBy !== column ? (
      <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
    ) : sortDirection === "DESC" ? (
      <ArrowDown className="h-3 w-3" aria-hidden="true" />
    ) : (
      <ArrowUp className="h-3 w-3" aria-hidden="true" />
    );

  const ariaSort = (column: EndpointSortColumn) =>
    sortBy === column ? (sortDirection === "DESC" ? "descending" : "ascending") : "none";

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 border-b-2 border-black px-4 py-2.5 sm:px-5">
        <div className="relative min-w-[220px] max-w-sm flex-1">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <input
            type="text"
            aria-label="Tìm theo đường dẫn endpoint"
            placeholder="Tìm theo đường dẫn, ví dụ: orders"
            value={uriInput}
            onChange={(e) => setUriInput(e.target.value)}
            className="w-full border-2 border-black bg-gray-50 py-1.5 pl-8 pr-8 font-mono text-xs font-bold text-black placeholder:font-sans placeholder:text-text-muted focus:bg-white focus:outline-none"
          />
          {uriInput && (
            <button
              type="button"
              onClick={() => setUriInput("")}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer border border-black bg-white p-0.5 text-black hover:bg-primary"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Lọc theo method">
          {METHODS.map((method) => {
            const on = methods.includes(method);
            return (
              <button
                key={method}
                type="button"
                aria-pressed={on}
                onClick={() => toggleMethod(method)}
                className={`cursor-pointer border-2 border-black px-2 py-0.5 font-mono text-[11px] font-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                  on ? "bg-primary text-black shadow-[2px_2px_0_0_#000]" : "bg-white text-black hover:bg-primary/20"
                }`}
              >
                {method}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 py-1 text-xs font-black uppercase tracking-wide transition-colors ${
            showFilters || activeRangeCount > 0 ? "bg-[#fef9c3]" : "bg-white hover:bg-primary/20"
          }`}
        >
          <SlidersHorizontal size={13} aria-hidden="true" />
          Bộ lọc số liệu
          {activeRangeCount > 0 && (
            <span className="border border-black bg-black px-1 text-[10px] text-white tabular-nums">{activeRangeCount}</span>
          )}
        </button>

        {hasAnyFilter && (
          <button type="button" onClick={clearAll} className="text-xs font-black uppercase tracking-wide text-text-muted underline-offset-2 hover:text-black hover:underline">
            Xóa bộ lọc
          </button>
        )}

        <span className="ml-auto inline-flex items-center border border-black bg-primary/40 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-black tabular-nums shadow-[1px_1px_0_0_#000]">
          {formatCount(meta?.totalElements ?? 0)} endpoint
        </span>
      </div>

      {/* Min/max filters */}
      {showFilters && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyRanges();
          }}
          className="border-b-2 border-black bg-gray-50 px-4 py-3 sm:px-5"
        >
          <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-5">
            {RANGE_FIELDS.map((field) => {
              const entry = rangeDraft[field.key] ?? { min: "", max: "" };
              const update = (part: "min" | "max", value: string) =>
                setRangeDraft((d) => ({ ...d, [field.key]: { ...(d[field.key] ?? { min: "", max: "" }), [part]: value } }));
              return (
                <fieldset key={field.key} className="min-w-0">
                  <legend className="mb-1 text-[10px] font-black uppercase tracking-wider text-text-muted">
                    {field.label}
                    {field.unit && ` (${field.unit})`}
                  </legend>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      aria-label={`${field.label} từ`}
                      placeholder="Từ"
                      value={entry.min}
                      onChange={(e) => update("min", e.target.value)}
                      className="w-full min-w-0 border-2 border-black bg-white px-1.5 py-1 text-xs font-bold tabular-nums focus:outline-none"
                    />
                    <span className="text-text-muted" aria-hidden="true">–</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      aria-label={`${field.label} đến`}
                      placeholder="Đến"
                      value={entry.max}
                      onChange={(e) => update("max", e.target.value)}
                      className="w-full min-w-0 border-2 border-black bg-white px-1.5 py-1 text-xs font-bold tabular-nums focus:outline-none"
                    />
                  </div>
                </fieldset>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            {rangeError && (
              <p role="alert" className="mr-auto text-xs font-bold text-red-700">
                {rangeError}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setRangeDraft({});
                setRanges({});
                setRangeError("");
                setPage(0);
              }}
              className="btn-secondary px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
            >
              Đặt lại
            </button>
            <button type="submit" className="btn-primary px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]">
              Áp dụng
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="px-4 pt-3 sm:px-5">
          <ErrorBanner message={error} onDismiss={() => setError("")} />
        </div>
      )}

      {/* Table */}
      {!initialLoading && items.length === 0 ? (
        <div className="flex min-h-[160px] flex-col items-center justify-center bg-gray-50 px-6 py-8 text-center">
          <div className="mb-3 grid h-11 w-11 place-items-center border-2 border-black bg-white shadow-[2px_2px_0_0_#000]">
            <Inbox size={22} className="text-black" aria-hidden="true" />
          </div>
          <p className="text-xs font-black uppercase tracking-wide text-black sm:text-sm">
            {hasAnyFilter ? "Không có endpoint nào khớp bộ lọc" : "Chưa có lượt gọi API"}
          </p>
          <p className="mt-1 text-xs font-medium text-text-muted">
            {hasAnyFilter ? "Thử nới lỏng hoặc xóa bộ lọc." : "Không có yêu cầu nào được ghi nhận trong khoảng thời gian này."}
          </p>
        </div>
      ) : (
        <div className={`overflow-x-auto transition-opacity ${loading && result ? "opacity-60" : ""}`}>
          {/* The fixed columns take about 830px (+128px with the action column); the minimum width keeps
              roughly 300px for the route, and the wrapper scrolls sideways on narrow screens. */}
          <table
            className={`w-full table-fixed border-collapse text-left text-sm ${onSelect ? "min-w-[1260px]" : "min-w-[1130px]"}`}
          >
            <thead>
              <tr className="border-b-2 border-black bg-[#e9f5ed] text-[11px] font-black uppercase tracking-wider text-black">
                <th className="px-4 py-2 text-left" aria-sort={ariaSort("uri")}>
                  <button type="button" onClick={() => toggleSort("uri")} className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap uppercase">
                    Endpoint {sortIcon("uri")}
                  </button>
                </th>
                {COLUMNS.map((column) => (
                  <th key={column.key} className={`${column.width ?? ""} px-2 py-2 text-right`} aria-sort={ariaSort(column.key)} title={column.title}>
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className="ml-auto inline-flex cursor-pointer items-center gap-1 whitespace-nowrap uppercase"
                    >
                      {column.label} {sortIcon(column.key)}
                    </button>
                  </th>
                ))}
                {onSelect && <th className="w-[128px] px-4 py-2 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-black/10 bg-white">
              {initialLoading
                ? Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={`skeleton-${idx}`} className="animate-pulse">
                      <td className="px-4 py-2.5">
                        <div className="h-5 w-64 bg-gray-200" />
                      </td>
                      {COLUMNS.map((column) => (
                        <td key={column.key} className="px-2 py-2.5">
                          <div className="ml-auto h-4 w-10 bg-gray-100" />
                        </td>
                      ))}
                      {onSelect && <td />}
                    </tr>
                  ))
                : items.map((item) => {
                    const key = `${item.method} ${item.uri}`;
                    const selected = selectedKey === key;
                    return (
                      <tr key={key} className={`transition-colors duration-150 ${selected ? "bg-[#fef9c3]" : "hover:bg-[#f3faf5]"}`}>
                        <td className="px-4 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <MethodBadge method={item.method} />
                            <span className="truncate font-mono text-xs font-bold text-black" title={item.uri}>
                              {item.uri}
                            </span>
                          </div>
                        </td>
                        {COLUMNS.map((column) => (
                          <td key={column.key} className="px-2 py-2 text-right text-xs font-bold tabular-nums text-black">
                            {column.render(item)}
                          </td>
                        ))}
                        {onSelect && (
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => onSelect(item)}
                              aria-pressed={selected}
                              aria-label={`${selectLabel ?? "Xem"} ${key}`}
                              className={`inline-flex h-7 cursor-pointer items-center border-2 border-black px-2 text-[11px] font-black uppercase text-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                                selected ? "bg-primary" : "bg-white hover:bg-primary/25"
                              }`}
                            >
                              {selected ? "Đang xem" : (selectLabel ?? "Xem")}
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.totalElements > PAGE_SIZE && (
        <CommissionPagination
          page={meta.page}
          size={meta.size}
          totalElements={meta.totalElements}
          totalPages={meta.totalPages}
          onPageChange={setPage}
          ariaLabel="Phân trang danh sách endpoint"
          disabled={loading}
          className="border-0 border-t-2 border-black shadow-none"
        />
      )}
    </div>
  );
}
