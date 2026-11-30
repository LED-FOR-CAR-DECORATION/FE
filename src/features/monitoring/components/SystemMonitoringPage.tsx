"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, History, RefreshCw } from "lucide-react";
import {
  fetchHistoryEndpointMetrics,
  fetchLiveEndpointMetrics,
  type EndpointListQuery,
  type LiveWindow,
} from "@/lib/api/monitoring";
import EndpointMetricsTable from "./EndpointMetricsTable";
import { PillGroup } from "./MonitoringUi";

type Mode = "live" | "history";
type RangePreset = "1h" | "6h" | "24h" | "7d" | "30d";
type RangeChoice = RangePreset | "custom";
type DayRange = { start: string; end: string };

const POLL_INTERVAL_MS = 15_000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_DAYS_BACK = 29;

const LIVE_WINDOWS: { value: LiveWindow; label: string }[] = [
  { value: "5m", label: "5 phút" },
  { value: "15m", label: "15 phút" },
  { value: "60m", label: "60 phút" },
];

const HISTORY_OPTIONS: { value: RangeChoice; label: string }[] = [
  { value: "1h", label: "1 giờ" },
  { value: "6h", label: "6 giờ" },
  { value: "24h", label: "24 giờ" },
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
  { value: "custom", label: "Tùy chọn" },
];

function vnToday(now: Date = new Date()): string {
  return new Date(now.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

function addDays(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function vnMidnight(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) - VN_OFFSET_MS);
}

function rangeForDays(days: DayRange): { from: Date; to: Date } {
  return { from: vnMidnight(days.start), to: vnMidnight(addDays(days.end, 1)) };
}

function validateDays(days: DayRange, today: string): string {
  if (!days.start || !days.end) return "Chọn đủ ngày bắt đầu và ngày kết thúc.";
  if (days.start > days.end) return "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.";
  if (days.start < addDays(today, -MAX_DAYS_BACK)) {
    return `Chỉ xem được số liệu trong ${MAX_DAYS_BACK + 1} ngày gần nhất.`;
  }
  if (days.end > today) return "Ngày kết thúc không được sau hôm nay.";
  return "";
}

function rangeForPreset(preset: RangePreset, now: Date): { from: Date; to: Date } {
  switch (preset) {
    case "1h":
      return { from: new Date(now.getTime() - HOUR_MS), to: now };
    case "6h":
      return { from: new Date(now.getTime() - 6 * HOUR_MS), to: now };
    case "24h":
      return { from: new Date(now.getTime() - DAY_MS), to: now };
    case "7d":
      return { from: new Date(now.getTime() - 7 * DAY_MS), to: now };
    case "30d": {
      const vnMidnightToday =
        Math.floor((now.getTime() + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
      return { from: new Date(vnMidnightToday - 29 * DAY_MS), to: now };
    }
  }
}

/**
 * Admin Endpoint Monitoring (/admin/monitoring):
 * Dedicated endpoint metrics list with Live (5m/15m/60m) & History (1h–30d / custom) modes,
 * quick 1-click presets + floating advanced filter popover, and zero-scroll bottom-pinned pagination.
 */
export default function SystemMonitoringPage() {
  const [mode, setMode] = useState<Mode>("live");
  const [liveWindow, setLiveWindow] = useState<LiveWindow>("15m");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshSignal, setRefreshSignal] = useState(0);

  // History range state
  const today = vnToday();
  const [historyChoice, setHistoryChoice] = useState<RangeChoice>("24h");
  const [customDays, setCustomDays] = useState<DayRange>(() => ({
    start: addDays(vnToday(), -6),
    end: vnToday(),
  }));
  const [draftDays, setDraftDays] = useState<DayRange>(() => ({
    start: addDays(vnToday(), -6),
    end: vnToday(),
  }));
  const [dayError, setDayError] = useState("");
  const [historyRange, setHistoryRange] = useState<{ from: Date; to: Date }>(() =>
    rangeForPreset("24h", new Date()),
  );

  // Auto-refresh polling in live mode
  useEffect(() => {
    if (mode !== "live" || !autoRefresh) return;
    const timer = globalThis.setInterval(() => {
      if (document.visibilityState === "visible") {
        setRefreshSignal((n) => n + 1);
      }
    }, POLL_INTERVAL_MS);
    return () => globalThis.clearInterval(timer);
  }, [mode, autoRefresh]);

  // Recompute history range when choice, applied customDays, or manual refresh changes
  useEffect(() => {
    if (mode !== "history") return;
    if (historyChoice === "custom") {
      setHistoryRange(rangeForDays(customDays));
    } else {
      setHistoryRange(rangeForPreset(historyChoice, new Date()));
    }
  }, [mode, historyChoice, customDays, refreshSignal]);

  const applyCustomDays = () => {
    const msg = validateDays(draftDays, vnToday());
    setDayError(msg);
    if (!msg) setCustomDays({ ...draftDays });
  };

  const fetchEndpointPage = useCallback(
    (query: EndpointListQuery) =>
      mode === "live"
        ? fetchLiveEndpointMetrics(liveWindow, query)
        : fetchHistoryEndpointMetrics(historyRange, query),
    [mode, liveWindow, historyRange],
  );

  return (
    <div className="manager-neo-dashboard flex min-h-[calc(100dvh-114px)] w-full flex-col gap-3 font-sans text-black xl:h-[calc(100dvh-114px)] xl:overflow-hidden">
      {/* 3-Tier Workspace Header */}
      <header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-black uppercase tracking-widest text-primary-ink">
            Admin Workspace
          </p>
          <h1 className="mt-0.5 pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Giám sát Endpoint
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Tra cứu hiệu năng từng API endpoint, lọc nhanh lỗi 5xx/độ trễ cao theo thời gian thực hoặc lịch sử.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Chế độ xem endpoint"
            className="flex border-2 border-black shadow-[2px_2px_0_0_#000]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "live"}
              onClick={() => setMode("live")}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-black uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                mode === "live" ? "bg-primary text-black" : "bg-white text-black hover:bg-primary/20"
              }`}
            >
              <Activity size={14} aria-hidden="true" />
              Trực tiếp
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "history"}
              onClick={() => setMode("history")}
              className={`inline-flex cursor-pointer items-center gap-1.5 border-l-2 border-black px-3 py-2 text-xs font-black uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                mode === "history" ? "bg-primary text-black" : "bg-white text-black hover:bg-primary/20"
              }`}
            >
              <History size={14} aria-hidden="true" />
              Lịch sử
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRefreshSignal((n) => n + 1)}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Làm mới
          </button>
        </div>
      </header>

      {/* Compact Timeframe Bar */}
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-2 border-black bg-white px-4 py-2 shadow-[4px_4px_0_0_#000]">
        {mode === "live" ? (
          <>
            <span className="inline-flex items-center gap-1.5 border border-black bg-black px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              <span
                className={`h-2 w-2 ${autoRefresh ? "animate-pulse bg-primary" : "bg-gray-400"}`}
                aria-hidden="true"
              />
              Trực tiếp
            </span>
            <PillGroup label="Khoảng" options={LIVE_WINDOWS} value={liveWindow} onChange={setLiveWindow} />
            <div className="hidden h-5 w-0.5 bg-black/15 sm:block" aria-hidden="true" />
            <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-black uppercase tracking-wider text-text-muted">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[#1f432b]"
              />
              Tự động cập nhật (15 giây)
            </label>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black">
              <History className="h-3 w-3" aria-hidden="true" />
              Lịch sử
            </span>
            <PillGroup
              label="Khoảng"
              options={HISTORY_OPTIONS}
              value={historyChoice}
              onChange={(next) => {
                setHistoryChoice(next);
                setDayError("");
              }}
            />
            {historyChoice === "custom" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  aria-label="Từ ngày"
                  min={addDays(today, -MAX_DAYS_BACK)}
                  max={today}
                  value={draftDays.start}
                  onChange={(e) => setDraftDays((d) => ({ ...d, start: e.target.value }))}
                  className="border-2 border-black bg-[#f7fbf8] px-2 py-1 text-xs font-bold text-black focus:bg-white focus:outline-none"
                />
                <span className="text-xs font-bold text-text-muted">–</span>
                <input
                  type="date"
                  aria-label="Đến ngày"
                  min={addDays(today, -MAX_DAYS_BACK)}
                  max={today}
                  value={draftDays.end}
                  onChange={(e) => setDraftDays((d) => ({ ...d, end: e.target.value }))}
                  className="border-2 border-black bg-[#f7fbf8] px-2 py-1 text-xs font-bold text-black focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={applyCustomDays}
                  className="btn-primary px-3 py-1 text-xs font-black uppercase"
                >
                  Xem
                </button>
              </div>
            )}
            {dayError && (
              <p role="alert" className="text-xs font-bold text-red-700">
                {dayError}
              </p>
            )}
          </>
        )}
      </div>

      {/* Full-height Endpoint Table + Detached Bottom Pager */}
      <EndpointMetricsTable
        fetchPage={fetchEndpointPage}
        reloadSignal={refreshSignal}
        chromeHeight={360}
      />
    </div>
  );
}
