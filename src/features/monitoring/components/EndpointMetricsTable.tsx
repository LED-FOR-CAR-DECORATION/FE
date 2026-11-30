"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Inbox,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import CommissionPagination from "@/features/commission/components/CommissionPagination";
import { useAdaptiveListRows } from "@/features/designer/hooks/useResponsiveGrid";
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

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

type Column = {
  key: EndpointSortColumn;
  label: string;
  title?: string;
  colClass: string;
  render: (item: EndpointMetricsItem) => ReactNode;
};

const COLUMNS: Column[] = [
  {
    key: "count",
    label: "Lượt gọi",
    colClass: "w-[8%]",
    render: (i) => <strong className="font-black">{formatCount(i.count)}</strong>,
  },
  {
    key: "requestsPerMinute",
    label: "/phút",
    title: "Lượt gọi mỗi phút",
    colClass: "w-[7%]",
    render: (i) => formatPerMinute(i.requestsPerMinute).replace("/phút", ""),
  },
  {
    key: "avgLatencyMs",
    label: "TB",
    title: "Độ trễ trung bình",
    colClass: "w-[7%]",
    render: (i) => formatLatency(i.avgLatencyMs),
  },
  {
    key: "p50LatencyMs",
    label: "p50",
    colClass: "w-[7%]",
    render: (i) => formatLatency(i.p50LatencyMs),
  },
  {
    key: "p95LatencyMs",
    label: "p95",
    colClass: "w-[8%]",
    render: (i) => (
      <strong className={`font-black ${TONE_TEXT[latencyTone(i.p95LatencyMs)]}`}>
        {formatLatency(i.p95LatencyMs)}
      </strong>
    ),
  },
  {
    key: "p99LatencyMs",
    label: "p99",
    colClass: "w-[7%]",
    render: (i) => formatLatency(i.p99LatencyMs),
  },
  {
    key: "maxLatencyMs",
    label: "Tối đa",
    colClass: "w-[8%]",
    render: (i) => formatLatency(i.maxLatencyMs),
  },
  {
    key: "clientErrors",
    label: "4xx",
    title: "Yêu cầu bị từ chối: dữ liệu sai, chưa đăng nhập, không có quyền, không tìm thấy",
    colClass: "w-[6%]",
    render: (i) => <span className="text-text-muted">{formatCount(i.clientErrors)}</span>,
  },
  {
    key: "serverErrors",
    label: "5xx",
    title: "Lỗi máy chủ",
    colClass: "w-[6%]",
    render: (i) => (
      <strong className={i.serverErrors > 0 ? "font-black text-red-700" : "text-text-muted"}>
        {formatCount(i.serverErrors)}
      </strong>
    ),
  },
  {
    key: "errorRate",
    label: "Tỉ lệ lỗi",
    title: "Lỗi 5xx trên tổng lượt gọi",
    colClass: "w-[10%]",
    render: (i) => (
      <span
        className={`inline-flex border border-black px-1.5 py-0.5 text-[11px] font-black ${TONE_BADGE[errorRateTone(i.errorRate)]}`}
      >
        {formatRate(i.errorRate)}
      </span>
    ),
  },
];

type RangeFieldMeta = {
  key: EndpointRangeFilterKey;
  label: string;
  unit: string;
  scale?: number;
  primary?: boolean;
};

/** 4 primary metrics shown by default in popover; 6 secondary metrics behind expandable toggle. */
const RANGE_FIELDS: RangeFieldMeta[] = [
  { key: "P95LatencyMs", label: "p95", unit: "ms", primary: true },
  { key: "ErrorRate", label: "Tỉ lệ lỗi", unit: "%", scale: 0.01, primary: true },
  { key: "ServerErrors", label: "Lỗi 5xx", unit: "", primary: true },
  { key: "Count", label: "Lượt gọi", unit: "", primary: true },
  { key: "RequestsPerMinute", label: "Lượt/phút", unit: "" },
  { key: "AvgLatencyMs", label: "Độ trễ TB", unit: "ms" },
  { key: "P50LatencyMs", label: "p50", unit: "ms" },
  { key: "P99LatencyMs", label: "p99", unit: "ms" },
  { key: "MaxLatencyMs", label: "Tối đa", unit: "ms" },
  { key: "ClientErrors", label: "Lỗi 4xx", unit: "" },
];

const PRIMARY_FIELDS = RANGE_FIELDS.filter((f) => f.primary);
const SECONDARY_FIELDS = RANGE_FIELDS.filter((f) => !f.primary);

type QuickPreset = {
  id: string;
  label: string;
  field: EndpointRangeFilterKey;
  min: number;
  toneClass: string;
};

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: "has-5xx",
    label: "Có lỗi 5xx",
    field: "ServerErrors",
    min: 1,
    toneClass: "bg-[#fecaca] text-black",
  },
  {
    id: "slow-p95",
    label: "Chậm (p95 ≥ 500ms)",
    field: "P95LatencyMs",
    min: 500,
    toneClass: "bg-[#fef08a] text-black",
  },
  {
    id: "has-4xx",
    label: "Có 4xx",
    field: "ClientErrors",
    min: 1,
    toneClass: "bg-[#fed7aa] text-black",
  },
  {
    id: "high-rpm",
    label: "Lưu lượng cao (≥ 10/phút)",
    field: "RequestsPerMinute",
    min: 10,
    toneClass: "bg-[#bae6fd] text-black",
  },
];

type RangeDraft = Partial<Record<EndpointRangeFilterKey, { min: string; max: string }>>;

function rangesToDraft(ranges: EndpointRangeFilters): RangeDraft {
  const draft: RangeDraft = {};
  for (const field of RANGE_FIELDS) {
    const r = ranges[field.key];
    if (!r) continue;
    const inv = field.scale ? 1 / field.scale : 1;
    const fmt = (v?: number) => (v == null ? "" : String(Number((v * inv).toFixed(4))));
    draft[field.key] = { min: fmt(r.min), max: fmt(r.max) };
  }
  return draft;
}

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

function formatRangeChip(field: RangeFieldMeta, min?: number, max?: number): string {
  const inv = field.scale ? 1 / field.scale : 1;
  const fmt = (v: number) => Number((v * inv).toFixed(2)).toLocaleString("vi-VN");
  const suffix = field.unit ? ` ${field.unit}` : "";
  if (min != null && max != null) return `${field.label}: ${fmt(min)}–${fmt(max)}${suffix}`;
  if (min != null) return `${field.label} ≥ ${fmt(min)}${suffix}`;
  if (max != null) return `${field.label} ≤ ${fmt(max)}${suffix}`;
  return field.label;
}

/**
 * Standardized Endpoint Metrics Table (/admin/monitoring):
 * - 1-click quick presets + non-disruptive floating advanced filter popover (4 primary + 6 expandable secondary)
 * - Active removable filter chips
 * - Full-bleed table-fixed layout with zero horizontal/vertical scroll on desktop + detached bottom pager
 */
export default function EndpointMetricsTable({
  fetchPage,
  reloadSignal = 0,
  onSelect,
  selectLabel,
  selectedKey,
  detachedPager = true,
  chromeHeight = 340,
}: {
  fetchPage: (query: EndpointListQuery) => Promise<EndpointListPage>;
  reloadSignal?: number;
  onSelect?: (item: EndpointMetricsItem) => void;
  selectLabel?: string;
  selectedKey?: string | null;
  detachedPager?: boolean;
  chromeHeight?: number;
}) {
  const { rows: adaptivePageSize, ready: rowsReady } = useAdaptiveListRows({
    estimatedRowHeight: 42,
    rowGap: 0,
    chromeHeight,
    minRows: 5,
    maxRows: 14,
    defaultRows: 8,
  });

  const [page, setPage] = useState(0);
  const [sortBy, setSortBy] = useState<EndpointSortColumn>("p95LatencyMs");
  const [sortDirection, setSortDirection] = useState<"ASC" | "DESC">("DESC");
  const [methods, setMethods] = useState<string[]>([]);
  const [uriInput, setUriInput] = useState("");
  const [uri, setUri] = useState("");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [rangeDraft, setRangeDraft] = useState<RangeDraft>({});
  const [ranges, setRanges] = useState<EndpointRangeFilters>({});
  const [rangeError, setRangeError] = useState("");
  const [result, setResult] = useState<EndpointListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close filter popover on outside click or Escape
  useEffect(() => {
    if (!popoverOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPopoverOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [popoverOpen]);

  // Debounce route search
  useEffect(() => {
    const timer = globalThis.setTimeout(() => {
      setUri(uriInput.trim());
      setPage(0);
    }, 300);
    return () => globalThis.clearTimeout(timer);
  }, [uriInput]);

  // Reset to page 0 when query source or adaptive page size changes
  useEffect(() => {
    setPage(0);
  }, [fetchPage, adaptivePageSize]);

  useEffect(() => {
    if (!rowsReady) return;
    const id = ++requestId.current;
    setLoading(true);
    fetchPage({ page, size: adaptivePageSize, sortBy, sortDirection, methods, uri, ranges })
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
  }, [fetchPage, page, adaptivePageSize, rowsReady, sortBy, sortDirection, methods, uri, ranges, reloadSignal]);

  // Clamp out-of-range page if resize grows pageSize
  useEffect(() => {
    if (!result?.meta) return;
    const maxPage = Math.max(0, result.meta.totalPages - 1);
    if (page > maxPage) setPage(maxPage);
  }, [page, result?.meta]);

  const toggleSort = (column: EndpointSortColumn) => {
    if (sortBy === column) {
      setSortDirection((d) => (d === "DESC" ? "ASC" : "DESC"));
    } else {
      setSortBy(column);
      setSortDirection(column === "uri" || column === "method" ? "ASC" : "DESC");
    }
    setPage(0);
  };

  const toggleMethod = (method: string) => {
    setMethods((current) =>
      current.includes(method) ? current.filter((m) => m !== method) : [...current, method],
    );
    setPage(0);
  };

  const isPresetActive = (preset: QuickPreset) => {
    const current = ranges[preset.field];
    return current?.min === preset.min && current?.max == null;
  };

  const togglePreset = (preset: QuickPreset) => {
    const next: EndpointRangeFilters = { ...ranges };
    if (isPresetActive(preset)) {
      delete next[preset.field];
    } else {
      next[preset.field] = { min: preset.min };
    }
    setRanges(next);
    setRangeDraft(rangesToDraft(next));
    setRangeError("");
    setPage(0);
  };

  const removeRangeField = (key: EndpointRangeFilterKey) => {
    const next: EndpointRangeFilters = { ...ranges };
    delete next[key];
    setRanges(next);
    setRangeDraft(rangesToDraft(next));
    setPage(0);
  };

  const openPopover = () => {
    if (!popoverOpen) {
      setRangeDraft(rangesToDraft(ranges));
      setRangeError("");
      // Auto-expand secondary section if any secondary filter is currently active
      if (SECONDARY_FIELDS.some((f) => ranges[f.key] != null)) {
        setShowMoreFields(true);
      }
    }
    setPopoverOpen((v) => !v);
  };

  const applyRanges = () => {
    const next = draftToRanges(rangeDraft);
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
    setPopoverOpen(false);
  };

  const clearAll = () => {
    setMethods([]);
    setUriInput("");
    setUri("");
    setRangeDraft({});
    setRanges({});
    setRangeError("");
    setPage(0);
  };

  const activeRangeEntries = RANGE_FIELDS.filter((f) => ranges[f.key] != null);
  const activeRangeCount = activeRangeEntries.length;
  const hasAnyFilter = methods.length > 0 || uri !== "" || activeRangeCount > 0;
  const items = (result?.items ?? []).slice(0, adaptivePageSize);
  const meta = result?.meta;
  const initialLoading = loading && !result;

  const sortIcon = (column: EndpointSortColumn) =>
    sortBy !== column ? (
      <ArrowUpDown className="h-3 w-3 shrink-0 opacity-40" aria-hidden="true" />
    ) : sortDirection === "DESC" ? (
      <ArrowDown className="h-3 w-3 shrink-0" aria-hidden="true" />
    ) : (
      <ArrowUp className="h-3 w-3 shrink-0" aria-hidden="true" />
    );

  const ariaSort = (column: EndpointSortColumn) =>
    sortBy === column ? (sortDirection === "DESC" ? "descending" : "ascending") : "none";

  const renderFieldInput = (field: RangeFieldMeta) => {
    const entry = rangeDraft[field.key] ?? { min: "", max: "" };
    const update = (part: "min" | "max", value: string) =>
      setRangeDraft((d) => ({
        ...d,
        [field.key]: { ...(d[field.key] ?? { min: "", max: "" }), [part]: value },
      }));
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
            className="w-full min-w-0 border-2 border-black bg-[#f7fbf8] px-2 py-1 text-xs font-bold tabular-nums text-black focus:bg-white focus:outline-none"
          />
          <span className="text-text-muted" aria-hidden="true">
            –
          </span>
          <input
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            aria-label={`${field.label} đến`}
            placeholder="Đến"
            value={entry.max}
            onChange={(e) => update("max", e.target.value)}
            className="w-full min-w-0 border-2 border-black bg-[#f7fbf8] px-2 py-1 text-xs font-bold tabular-nums text-black focus:bg-white focus:outline-none"
          />
        </div>
      </fieldset>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Main Standardized Table Card */}
      <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
        {/* Toolbar Row 1: Search + Methods + Quick Presets + Advanced Filter Popover */}
        <div className="shrink-0 space-y-2 border-b-2 border-black bg-white px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[200px] max-w-xs flex-1">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-black"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Tìm theo đường dẫn endpoint"
                placeholder="Tìm theo đường dẫn, ví dụ: orders"
                value={uriInput}
                onChange={(e) => setUriInput(e.target.value)}
                className="w-full border-2 border-black bg-[#f7fbf8] py-1.5 pl-8 pr-8 font-mono text-xs font-bold text-black placeholder:font-sans placeholder:text-text-muted focus:bg-white focus:outline-none"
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

            {/* Method Chips */}
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Lọc theo method">
              {METHODS.map((method) => {
                const on = methods.includes(method);
                return (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleMethod(method)}
                    className={`cursor-pointer border-2 border-black px-2 py-1 font-mono text-[11px] font-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                      on ? "bg-primary text-black shadow-[2px_2px_0_0_#000]" : "bg-white text-black hover:bg-primary/20"
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>

            {/* Quick 1-click Presets */}
            <div className="hidden h-5 w-0.5 bg-black/15 xl:block" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Lọc nhanh">
              {QUICK_PRESETS.map((preset) => {
                const active = isPresetActive(preset);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePreset(preset)}
                    className={`cursor-pointer border-2 border-black px-2 py-1 text-[11px] font-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                      active
                        ? `${preset.toneClass} shadow-[2px_2px_0_0_#000]`
                        : "bg-white text-black hover:bg-neutral-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Advanced Filter Popover Trigger */}
            <div ref={popoverRef} className="relative ml-auto flex items-center gap-2">
              <button
                type="button"
                aria-expanded={popoverOpen}
                aria-haspopup="dialog"
                onClick={openPopover}
                className={`inline-flex cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 py-1 text-xs font-black uppercase tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                  popoverOpen || activeRangeCount > 0
                    ? "bg-[#fef9c3] text-black shadow-[2px_2px_0_0_#000]"
                    : "bg-white text-black hover:bg-primary/20"
                }`}
              >
                <SlidersHorizontal size={13} aria-hidden="true" />
                Bộ lọc nâng cao
                {activeRangeCount > 0 && (
                  <span className="border border-black bg-black px-1 text-[10px] text-white tabular-nums">
                    {activeRangeCount}
                  </span>
                )}
              </button>

              <span className="inline-flex items-center border-2 border-black bg-primary/40 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-black tabular-nums">
                {formatCount(meta?.totalElements ?? 0)} endpoint
              </span>

              {/* Floating Popover (never pushes the table downward) */}
              {popoverOpen && (
                <form
                  role="dialog"
                  aria-label="Bộ lọc số liệu nâng cao"
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyRanges();
                  }}
                  className="absolute right-0 top-full z-40 mt-2 w-[min(520px,92vw)] border-2 border-black bg-white p-4 shadow-[6px_6px_0_0_#000]"
                >
                  <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-black pb-2">
                    <p className="text-xs font-black uppercase tracking-wider text-black">
                      Bộ lọc số liệu nâng cao
                    </p>
                    <button
                      type="button"
                      onClick={() => setPopoverOpen(false)}
                      aria-label="Đóng bộ lọc"
                      className="cursor-pointer border border-black bg-white p-0.5 text-black hover:bg-neutral-100"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Primary 4 fields */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {PRIMARY_FIELDS.map(renderFieldInput)}
                  </div>

                  {/* Expandable 6 secondary fields */}
                  <div className="mt-3 border-t-2 border-dashed border-black/20 pt-2.5">
                    <button
                      type="button"
                      aria-expanded={showMoreFields}
                      onClick={() => setShowMoreFields((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-primary-ink hover:text-black"
                    >
                      <ChevronDown
                        size={14}
                        className={`transition-transform ${showMoreFields ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                      {showMoreFields ? "Thu gọn chỉ số phụ" : "Mở rộng thêm 6 chỉ số (TB, p50, p99, Tối đa, 4xx, /phút)"}
                    </button>

                    {showMoreFields && (
                      <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {SECONDARY_FIELDS.map(renderFieldInput)}
                      </div>
                    )}
                  </div>

                  {rangeError && (
                    <p
                      role="alert"
                      className="mt-3 border-2 border-red-600 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700"
                    >
                      {rangeError}
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-end gap-2 border-t-2 border-black pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setRangeDraft({});
                        setRanges({});
                        setRangeError("");
                        setPage(0);
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs font-black uppercase"
                    >
                      Đặt lại
                    </button>
                    <button type="submit" className="btn-primary px-3.5 py-1.5 text-xs font-black uppercase">
                      Áp dụng
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Active Filter Chips Row */}
          {hasAnyFilter && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
              <span className="font-black uppercase tracking-wider text-text-muted">Đang lọc:</span>
              {activeRangeEntries.map((field) => {
                const r = ranges[field.key]!;
                return (
                  <span
                    key={field.key}
                    className="inline-flex items-center gap-1 border border-black bg-[#fef9c3] px-2 py-0.5 font-bold text-black"
                  >
                    {formatRangeChip(field, r.min, r.max)}
                    <button
                      type="button"
                      onClick={() => removeRangeField(field.key)}
                      aria-label={`Bỏ lọc ${field.label}`}
                      className="cursor-pointer hover:text-red-700"
                    >
                      <X size={11} aria-hidden="true" />
                    </button>
                  </span>
                );
              })}
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 cursor-pointer font-black uppercase tracking-wide text-text-muted underline-offset-2 hover:text-black hover:underline"
              >
                Xóa tất cả
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="shrink-0 px-4 pt-3">
            <ErrorBanner message={error} onDismiss={() => setError("")} />
          </div>
        )}

        {/* Table Body */}
        {!initialLoading && items.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center bg-gray-50 px-6 py-8 text-center">
            <div className="mb-3 grid h-11 w-11 place-items-center border-2 border-black bg-white shadow-[2px_2px_0_0_#000]">
              <Inbox size={22} className="text-black" aria-hidden="true" />
            </div>
            <p className="text-xs font-black uppercase tracking-wide text-black sm:text-sm">
              {hasAnyFilter ? "Không có endpoint nào khớp bộ lọc" : "Chưa có lượt gọi API"}
            </p>
            <p className="mt-1 text-xs font-medium text-text-muted">
              {hasAnyFilter
                ? "Thử nới lỏng hoặc xóa bộ lọc."
                : "Không có yêu cầu nào được ghi nhận trong khoảng thời gian này."}
            </p>
          </div>
        ) : (
          <div
            className={`min-h-0 flex-1 overflow-y-auto overflow-x-auto lg:overflow-x-hidden transition-opacity ${
              loading && result ? "opacity-60" : ""
            }`}
          >
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <colgroup>
                <col className={onSelect ? "w-[22%]" : "w-[26%]"} />
                {COLUMNS.map((c) => (
                  <col key={c.key} className={c.colClass} />
                ))}
                {onSelect && <col className="w-[4%]" />}
              </colgroup>
              <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
                <tr>
                  <th className="px-3.5 py-2 text-left" aria-sort={ariaSort("uri")}>
                    <button
                      type="button"
                      onClick={() => toggleSort("uri")}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap uppercase"
                    >
                      Endpoint {sortIcon("uri")}
                    </button>
                  </th>
                  {COLUMNS.map((column) => (
                    <th
                      key={column.key}
                      className="px-2 py-2 text-right"
                      aria-sort={ariaSort(column.key)}
                      title={column.title}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key)}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1 whitespace-nowrap uppercase"
                      >
                        {column.label} {sortIcon(column.key)}
                      </button>
                    </th>
                  ))}
                  {onSelect && <th className="px-3 py-2 text-right">Xem</th>}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/15 bg-white">
                {initialLoading
                  ? Array.from({ length: Math.min(6, adaptivePageSize) }).map((_, idx) => (
                      <tr key={`skeleton-${idx}`} className="animate-pulse">
                        <td className="px-3.5 py-2">
                          <div className="h-5 w-48 bg-gray-200" />
                        </td>
                        {COLUMNS.map((column) => (
                          <td key={column.key} className="px-2 py-2">
                            <div className="ml-auto h-4 w-9 bg-gray-100" />
                          </td>
                        ))}
                        {onSelect && <td />}
                      </tr>
                    ))
                  : items.map((item) => {
                      const key = `${item.method} ${item.uri}`;
                      const selected = selectedKey === key;
                      return (
                        <tr
                          key={key}
                          className={`transition-colors duration-150 ${
                            selected ? "bg-[#fef9c3]" : "hover:bg-[#f3faf5]"
                          }`}
                        >
                          <td className="px-3.5 py-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <MethodBadge method={item.method} />
                              <span className="truncate font-mono text-xs font-bold text-black" title={item.uri}>
                                {item.uri}
                              </span>
                            </div>
                          </td>
                          {COLUMNS.map((column) => (
                            <td
                              key={column.key}
                              className="px-2 py-2 text-right text-xs font-bold tabular-nums text-black"
                            >
                              {column.render(item)}
                            </td>
                          ))}
                          {onSelect && (
                            <td className="px-3 py-2 text-right">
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
      </div>

      {/* Detached Bottom Pagination Card (always pinned at bottom per /ui & /paging) */}
      {detachedPager && (
        <CommissionPagination
          page={meta?.page ?? page}
          size={meta?.size ?? adaptivePageSize}
          totalElements={meta?.totalElements ?? 0}
          totalPages={Math.max(1, meta?.totalPages ?? 1)}
          onPageChange={setPage}
          ariaLabel="Phân trang danh sách endpoint"
          disabled={loading}
          className="mt-auto shrink-0"
        />
      )}
    </div>
  );
}
