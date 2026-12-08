"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, SlidersHorizontal, X } from "lucide-react";
import CommissionPagination from "@/features/commission/components/CommissionPagination";
import {
  describeMonitoringError,
  type EndpointListPage,
  type EndpointListQuery,
  type EndpointMetricsItem,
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
import { describeRule, newRule, rulesToQuery, validateRules, type FilterRule } from "../endpointFilterRules";
import FilterRuleBuilder from "./FilterRuleBuilder";
import { ErrorBanner, MethodBadge } from "./MonitoringUi";

const PAGE_SIZE = 10;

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

/**
 * Full endpoint metrics table (MON-05 live / MON-06 history): filter rules (route, method and any
 * numeric column), sortable headers and server-side paging.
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
  const [showFilters, setShowFilters] = useState(false);
  // Rules being edited in the builder, and the ones applied to the query.
  const [draftRules, setDraftRules] = useState<FilterRule[]>([]);
  const [appliedRules, setAppliedRules] = useState<FilterRule[]>([]);
  const [ruleError, setRuleError] = useState("");
  const [result, setResult] = useState<EndpointListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const { uri, methods, ranges } = useMemo(() => rulesToQuery(appliedRules), [appliedRules]);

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

  const applyRules = (rules: FilterRule[]) => {
    // Checked here so an incomplete or contradictory rule never reaches the API (it would answer 400).
    const message = validateRules(rules);
    setRuleError(message);
    if (message) return;
    setAppliedRules(rules);
    setPage(0);
  };

  const openFilters = () => {
    // Start editing from what is applied, with an empty first rule when there is none yet.
    if (!showFilters) {
      setDraftRules(appliedRules.length > 0 ? appliedRules : [newRule("uri")]);
      setRuleError("");
    }
    setShowFilters((v) => !v);
  };

  const removeAppliedRule = (id: string) => {
    const next = appliedRules.filter((rule) => rule.id !== id);
    setAppliedRules(next);
    setDraftRules((draft) => draft.filter((rule) => rule.id !== id));
    setPage(0);
  };

  const clearAll = () => {
    setDraftRules([]);
    setAppliedRules([]);
    setRuleError("");
    setPage(0);
  };

  const hasAnyFilter = appliedRules.length > 0;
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
      {/* Toolbar: filter button, the applied rules as removable chips, and the result count */}
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-black px-4 py-2.5 sm:px-5">
        <button
          type="button"
          aria-expanded={showFilters}
          onClick={openFilters}
          className={`inline-flex cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 py-1 text-xs font-black uppercase tracking-wide transition-colors ${
            showFilters || hasAnyFilter ? "bg-[#fef9c3]" : "bg-white hover:bg-primary/20"
          }`}
        >
          <SlidersHorizontal size={13} aria-hidden="true" />
          Bộ lọc
          {hasAnyFilter && (
            <span className="border border-black bg-black px-1 text-[10px] text-white tabular-nums">{appliedRules.length}</span>
          )}
        </button>

        {appliedRules.map((rule) => (
          <span
            key={rule.id}
            className="inline-flex max-w-[280px] items-center gap-1.5 border-2 border-black bg-white py-0.5 pl-2 pr-0.5 text-[11px] font-bold text-black shadow-[1px_1px_0_0_#000]"
          >
            <span className="truncate" title={describeRule(rule)}>
              {describeRule(rule)}
            </span>
            <button
              type="button"
              onClick={() => removeAppliedRule(rule.id)}
              aria-label={`Bỏ điều kiện ${describeRule(rule)}`}
              className="shrink-0 cursor-pointer border border-black bg-white p-0.5 text-black hover:bg-[#fecaca]"
            >
              <X size={11} aria-hidden="true" />
            </button>
          </span>
        ))}

        {hasAnyFilter && (
          <button type="button" onClick={clearAll} className="text-xs font-black uppercase tracking-wide text-text-muted underline-offset-2 hover:text-black hover:underline">
            Xóa bộ lọc
          </button>
        )}

        <span className="ml-auto inline-flex items-center border border-black bg-primary/40 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-black tabular-nums shadow-[1px_1px_0_0_#000]">
          {formatCount(meta?.totalElements ?? 0)} endpoint
        </span>
      </div>

      {showFilters && (
        <FilterRuleBuilder
          rules={draftRules}
          onChange={(rules) => {
            setDraftRules(rules);
            setRuleError("");
          }}
          onApply={() => applyRules(draftRules)}
          onClear={clearAll}
          error={ruleError}
        />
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
