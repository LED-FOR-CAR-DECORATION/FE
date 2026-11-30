"use client";

import { useId, type ReactNode } from "react";
import { AlertTriangle, CircleHelp, X, type LucideIcon } from "lucide-react";
import type { ComponentStatus } from "@/lib/api/monitoring";
import { TONE_TEXT, formatLatency, latencyTone } from "../format";

/* ------------------------------ Panel ------------------------------ */

export function Panel({
  label,
  icon: Icon,
  iconBoxClass = "bg-primary",
  title,
  titleAddon,
  description,
  actions,
  children,
  className = "",
  compact = false,
}: {
  label: string;
  icon: LucideIcon;
  iconBoxClass?: string;
  title: string;
  /** Shown right after the title, e.g. an <InfoTip>. */
  titleAddon?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <section
      aria-label={label}
      className={`flex flex-col border-2 border-black bg-white shadow-[4px_4px_0_0_#000] ${className}`}
    >
      <div
        className={`flex shrink-0 flex-wrap justify-between gap-3 border-b-2 border-black ${
          compact ? "px-4 py-2.5" : "px-4 py-3 sm:px-5"
        } ${description ? "items-start" : "items-center"}`}
      >
        {/* Without a subtitle the title is a single line, so centre it on the icon. */}
        <div className={`flex min-w-0 gap-2.5 ${description ? "items-start" : "items-center"}`}>
          <div
            className={`grid shrink-0 place-items-center border-2 border-black shadow-[2px_2px_0_0_#000] ${
              compact ? "h-8 w-8" : "h-9 w-9"
            } ${description ? "mt-0.5" : ""} ${iconBoxClass}`}
          >
            <Icon className="h-4 w-4 text-black" strokeWidth={2.25} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-sm font-black uppercase tracking-wider text-black sm:text-base">
              {title}
              {titleAddon}
            </h2>
            {description && <p className="mt-0.5 text-xs font-medium text-text-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/* --------------------------- Metric card --------------------------- */

export function MetricCard({
  title,
  subtitle,
  value,
  valueClassName = "text-black",
  icon: Icon,
  iconBoxClass,
  badge,
  footer,
  loading = false,
  compact = false,
}: {
  title: string;
  subtitle: string;
  value: string;
  valueClassName?: string;
  icon: LucideIcon;
  iconBoxClass: string;
  badge?: { label: string; className: string };
  footer: ReactNode;
  loading?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex h-full flex-col justify-between border-2 border-black bg-white shadow-[4px_4px_0_0_#000] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] ${
        compact ? "p-3.5 sm:p-4" : "p-5"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-start gap-2.5">
            <div
              className={`grid shrink-0 place-items-center border-2 border-black shadow-[2px_2px_0_0_#000] ${
                compact ? "h-8 w-8" : "h-9 w-9"
              } ${iconBoxClass}`}
            >
              <Icon className="h-4 w-4 text-black" strokeWidth={2.25} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black uppercase leading-snug tracking-wider text-black">{title}</p>
              <p className="mt-0.5 text-[11px] font-medium leading-snug text-text-muted">{subtitle}</p>
            </div>
          </div>
          {badge && (
            <span
              className={`inline-flex shrink-0 items-center border border-black px-2 py-0.5 text-[10px] font-black uppercase tracking-wider whitespace-nowrap shadow-[1px_1px_0_0_#000] ${badge.className}`}
            >
              {badge.label}
            </span>
          )}
        </div>

        <div className={compact ? "mt-2.5" : "mt-4"}>
          {loading ? (
            <div className="h-7 w-28 animate-pulse bg-gray-200" />
          ) : (
            <span className={`text-xl font-black tracking-tight tabular-nums sm:text-2xl ${valueClassName}`}>{value}</span>
          )}
        </div>
      </div>

      <div
        className={`border-t-2 border-dashed border-gray-200 text-xs font-medium leading-relaxed text-text-muted ${
          compact ? "mt-2.5 pt-2.5" : "mt-4 pt-3.5"
        }`}
      >
        {footer}
      </div>
    </div>
  );
}

/* ----------------------------- Info tip ---------------------------- */

/** "(?)" icon that shows an explanation on hover or keyboard focus. */
export function InfoTip({ label, children, align = "left" }: { label: string; children: ReactNode; align?: "left" | "right" }) {
  const id = useId();
  return (
    <span className="group/info relative inline-flex normal-case tracking-normal">
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        className="inline-flex cursor-help items-center text-text-muted transition-colors hover:text-black focus-visible:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >
        <CircleHelp className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
      </button>
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none invisible absolute top-full z-30 mt-2 w-[min(360px,80vw)] border-2 border-black bg-white px-3 py-2.5 text-left text-xs font-medium leading-relaxed text-black opacity-0 shadow-[3px_3px_0_0_#000] transition-opacity duration-150 group-hover/info:visible group-hover/info:opacity-100 group-focus-within/info:visible group-focus-within/info:opacity-100 ${
          align === "right" ? "right-0" : "left-0"
        }`}
      >
        {children}
      </span>
    </span>
  );
}

/* -------------------------- Latency strip -------------------------- */

const LATENCY_CELLS = [
  { key: "avg", label: "Trung bình (avg)" },
  { key: "p50", label: "p50 (median)" },
  { key: "p95", label: "p95" },
  { key: "p99", label: "p99" },
  { key: "max", label: "Tối đa (max)" },
] as const;

/** One explanation for all latency figures, shown in the latency panel's (?) icon. */
export const LATENCY_EXPLANATION = (
  <span className="block space-y-1.5">
    <span className="block">
      <strong>Trung bình:</strong> dễ bị vài yêu cầu rất chậm kéo lên hoặc nhiều yêu cầu nhanh kéo xuống.
    </span>
    <span className="block">
      <strong>p50 (median):</strong> một nửa số yêu cầu nhanh hơn mức này, tức trải nghiệm thường gặp.
    </span>
    <span className="block">
      <strong>p95:</strong> 95% yêu cầu nhanh hơn mức này. Đây là chỉ số chính để phát hiện hệ thống chậm.
    </span>
    <span className="block">
      <strong>p99:</strong> 1% yêu cầu chậm nhất bắt đầu từ mức này.
    </span>
    <span className="block">
      <strong>Tối đa:</strong> một yêu cầu chậm nhất, có thể chỉ là trường hợp cá biệt.
    </span>
    <span className="block text-text-muted">
      p50, p95 và p99 được ước tính theo các mốc cố định (25 ms, 50 ms, 100 ms, … 10 s), nên chỉ chính xác đến mốc gần nhất.
    </span>
  </span>
);

export function LatencyStrip({
  loading,
  ...values
}: {
  loading: boolean;
  avg?: number | null;
  p50?: number | null;
  p95?: number | null;
  p99?: number | null;
  max?: number | null;
}) {
  return (
    <div>
      <dl className="grid grid-cols-1 divide-y-2 divide-black/10 sm:grid-cols-5 sm:divide-x-2 sm:divide-y-0">
        {LATENCY_CELLS.map((cell) => {
          const value = values[cell.key];
          const main = cell.key === "p95";
          const tone = latencyTone(value);
          return (
            <div key={cell.key} className={`px-4 py-3 ${main ? "bg-[#e0f2fe]" : ""}`}>
              <dt className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-text-muted">
                {cell.label}
                {main && (
                  <span className="border border-black bg-[#7dd3fc] px-1 py-px text-[9px] text-black">Chỉ số chính</span>
                )}
              </dt>
              <dd className={`mt-1 font-black tabular-nums ${main ? "text-2xl" : "text-lg"} ${main ? TONE_TEXT[tone] : "text-black"}`}>
                {loading ? <span className="inline-block h-6 w-20 animate-pulse bg-gray-200" /> : formatLatency(value)}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/* ------------------------- Small indicators ------------------------ */

const STATUS_STYLES: Record<string, { label: string; className: string; dot: string }> = {
  UP: { label: "Hoạt động", className: "bg-primary text-black", dot: "bg-primary-ink" },
  DOWN: { label: "Mất kết nối", className: "bg-[#fecaca] text-black", dot: "bg-red-700" },
  OUT_OF_SERVICE: { label: "Ngừng phục vụ", className: "bg-[#fed7aa] text-black", dot: "bg-[#c2410c]" },
  UNKNOWN: { label: "Không rõ", className: "bg-gray-100 text-black", dot: "bg-gray-500" },
  // Redis switched off by configuration (app.redis.enabled=false), not a failure.
  DISABLED: { label: "Đã tắt", className: "bg-white text-text-muted", dot: "bg-gray-300" },
};

export function StatusBadge({ status }: { status: ComponentStatus }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.UNKNOWN;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border border-black px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-[1px_1px_0_0_#000] ${style.className}`}
    >
      <span className={`h-2 w-2 ${style.dot} ${status === "UP" ? "animate-pulse" : ""}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}

const METHOD_STYLES: Record<string, string> = {
  GET: "bg-[#bae6fd]",
  POST: "bg-primary/60",
  PUT: "bg-[#fef08a]",
  PATCH: "bg-[#e9d5ff]",
  DELETE: "bg-[#fecaca]",
};

export function MethodBadge({ method }: { method: string }) {
  return (
    <span
      className={`inline-flex w-[58px] shrink-0 justify-center border border-black px-1 py-0.5 font-mono text-[10px] font-black text-black ${METHOD_STYLES[method] ?? "bg-gray-100"}`}
    >
      {method}
    </span>
  );
}

/** Pill group styled like the month pills on the manager dashboard. */
export function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="text-[11px] font-black uppercase tracking-wider text-text-muted">{label}:</span>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`cursor-pointer border-2 border-black px-2.5 py-1 text-xs font-black uppercase tracking-wide transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-50 ${
              active ? "bg-primary text-black shadow-[2px_2px_0_0_#000]" : "bg-white text-black hover:bg-primary/20"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function ErrorBanner({ message, onRetry, onDismiss }: { message: string; onRetry?: () => void; onDismiss?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-[#fee2e2] px-4 py-2.5 text-xs font-bold text-black shadow-[4px_4px_0_0_#000]"
    >
      <span className="inline-flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
        {message}
      </span>
      <span className="flex items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-secondary px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
          >
            Thử lại
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thông báo lỗi"
            className="shrink-0 cursor-pointer border border-black bg-white p-1 text-black transition-colors hover:bg-gray-100"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </span>
    </div>
  );
}
