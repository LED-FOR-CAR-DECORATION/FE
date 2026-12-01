import axios from "axios";
import { getApiBaseUrl, OpenAPI } from "./client";
import { getSessionToken } from "../auth/session";

/* ------------------------------------------------------------------ */
/* Types mirror the backend monitoring module (MON-02/03/05/06).       */
/* Latency fields and errorRate are null when there were no requests.  */
/* errorRate and cpuUsage are ratios from 0 to 1.                      */
/* ------------------------------------------------------------------ */

export type LiveWindow = "5m" | "15m" | "60m";
export type HistoryInterval = "1m" | "5m" | "15m" | "1h" | "1d";
export type ComponentStatus = "UP" | "DOWN" | "OUT_OF_SERVICE" | "UNKNOWN" | "DISABLED" | string;

export interface LiveSystemMetrics {
  generatedAt: string;
  window: { from: string; to: string };
  instance: { instanceId: string; startedAt: string; uptimeSeconds: number };
  overview: {
    totalRequests: number;
    requestsPerMinute: number;
    avgLatencyMs: number | null;
    p50LatencyMs: number | null;
    p95LatencyMs: number | null;
    p99LatencyMs: number | null;
    maxLatencyMs: number | null;
    clientErrorCount: number;
    serverErrorCount: number;
    errorRate: number | null;
  };
  components: {
    db: {
      status: ComponentStatus;
      activeConnections: number | null;
      idleConnections: number | null;
      pendingConnections: number | null;
    };
    redis: { status: ComponentStatus };
    jvm: {
      heapUsedMb: number | null;
      heapMaxMb: number | null;
      threadsLive: number | null;
      cpuUsage: number | null;
    };
  };
}

export interface HistoryStats {
  requestCount: number;
  requestsPerMinute: number;
  avgLatencyMs: number | null;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
  p99LatencyMs: number | null;
  maxLatencyMs: number | null;
  clientErrors: number;
  serverErrors: number;
  errorRate: number | null;
}

export interface HistoryPoint extends HistoryStats {
  periodStart: string;
}

export interface MetricsHistory {
  from: string;
  to: string;
  interval: HistoryInterval;
  filter: { method: string | null; uri: string | null };
  summary: HistoryStats;
  points: HistoryPoint[];
}

/* ------------------------- Endpoint tables ------------------------- */

/** One row of the endpoint metrics tables (MON-05 live, MON-06 history). */
export interface EndpointMetricsItem {
  method: string;
  uri: string;
  count: number;
  requestsPerMinute: number;
  avgLatencyMs: number | null;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
  p99LatencyMs: number | null;
  maxLatencyMs: number | null;
  clientErrors: number;
  serverErrors: number;
  errorRate: number | null;
}

export type EndpointSortColumn =
  | "method"
  | "uri"
  | "count"
  | "requestsPerMinute"
  | "avgLatencyMs"
  | "p50LatencyMs"
  | "p95LatencyMs"
  | "p99LatencyMs"
  | "maxLatencyMs"
  | "clientErrors"
  | "serverErrors"
  | "errorRate";

/** Numeric columns that accept min/max filters (`min<Name>` / `max<Name>` query params). */
export type EndpointRangeFilterKey =
  | "Count"
  | "RequestsPerMinute"
  | "AvgLatencyMs"
  | "P50LatencyMs"
  | "P95LatencyMs"
  | "P99LatencyMs"
  | "MaxLatencyMs"
  | "ClientErrors"
  | "ServerErrors"
  | "ErrorRate";

export type EndpointRangeFilters = Partial<Record<EndpointRangeFilterKey, { min?: number; max?: number }>>;

export interface EndpointListQuery {
  page: number;
  size: number;
  sortBy: EndpointSortColumn;
  sortDirection: "ASC" | "DESC";
  methods: string[];
  uri: string;
  ranges: EndpointRangeFilters;
}

export interface EndpointListMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  from: string;
  to: string;
}

export interface EndpointListPage {
  items: EndpointMetricsItem[];
  meta: EndpointListMeta;
}

/* ----------------------------- Calls ------------------------------ */

async function authorizedGet<T, M = unknown>(path: string, params: Record<string, unknown>): Promise<{ data: T; meta: M }> {
  const token = await getSessionToken();
  const response = await axios.get<{ data: T; meta: M }>(path, {
    baseURL: getApiBaseUrl(),
    withCredentials: OpenAPI.WITH_CREDENTIALS,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    params,
    // Repeated params (method=GET&method=PUT) instead of axios's default method[]=GET.
    paramsSerializer: { indexes: null },
  });
  return response.data;
}

/** GET /api/management/admin/system/metrics (ADMIN). Live figures of the instance that serves the call. */
export async function fetchLiveSystemMetrics(params: { window: LiveWindow }): Promise<LiveSystemMetrics> {
  return (await authorizedGet<LiveSystemMetrics>("/api/management/admin/system/metrics", params)).data;
}

/**
 * GET /api/management/admin/system/metrics/history (ADMIN).
 * `from`/`to` are sent as UTC ISO strings so no "+07:00" needs URL encoding.
 */
export async function fetchMetricsHistory(params: {
  from: Date;
  to: Date;
  /** Leave out to let the backend pick it from the range length (the response says which). */
  interval?: HistoryInterval;
  method?: string | null;
  uri?: string | null;
}): Promise<MetricsHistory> {
  const result = await authorizedGet<MetricsHistory>("/api/management/admin/system/metrics/history", {
    from: params.from.toISOString(),
    to: params.to.toISOString(),
    interval: params.interval || undefined,
    method: params.method || undefined,
    uri: params.uri || undefined,
  });
  return result.data;
}

function endpointListParams(query: EndpointListQuery): Record<string, unknown> {
  const params: Record<string, unknown> = {
    page: query.page,
    size: query.size,
    sortBy: query.sortBy,
    sortDirection: query.sortDirection,
    method: query.methods.length > 0 ? query.methods : undefined,
    uri: query.uri.trim() || undefined,
  };
  for (const [key, range] of Object.entries(query.ranges)) {
    if (range?.min != null) params[`min${key}`] = range.min;
    if (range?.max != null) params[`max${key}`] = range.max;
  }
  return params;
}

/** GET /api/management/admin/system/metrics/endpoints (ADMIN). Every endpoint over the live window. */
export async function fetchLiveEndpointMetrics(window: LiveWindow, query: EndpointListQuery): Promise<EndpointListPage> {
  const result = await authorizedGet<EndpointMetricsItem[], EndpointListMeta>("/api/management/admin/system/metrics/endpoints", {
    window,
    ...endpointListParams(query),
  });
  return { items: result.data, meta: result.meta };
}

/** GET /api/management/admin/system/metrics/history/endpoints (ADMIN). Every endpoint over a stored range. */
export async function fetchHistoryEndpointMetrics(range: { from: Date; to: Date }, query: EndpointListQuery): Promise<EndpointListPage> {
  const result = await authorizedGet<EndpointMetricsItem[], EndpointListMeta>(
    "/api/management/admin/system/metrics/history/endpoints",
    { from: range.from.toISOString(), to: range.to.toISOString(), ...endpointListParams(query) },
  );
  return { items: result.data, meta: result.meta };
}

/** Turns a backend error into a Vietnamese message for the alert banner. */
export function describeMonitoringError(error: unknown, fallback: string): string {
  const response = (error as { response?: { status?: number; data?: { code?: string; message?: string; details?: { message?: string }[] } } })
    ?.response;
  if (response?.status === 403) return "Chỉ tài khoản Quản trị viên mới xem được số liệu giám sát.";
  if (response?.data?.code === "INVALID_METRICS_RANGE") {
    return `Khoảng thời gian không hợp lệ: ${response.data.message ?? ""}`.trim();
  }
  if (response?.data?.code === "VALIDATION_FAILED" && response.data.details?.length) {
    return `Bộ lọc không hợp lệ: ${response.data.details.map((d) => d.message).filter(Boolean).join("; ")}`;
  }
  if (response?.data?.message) return response.data.message;
  return (error as Error)?.message || fallback;
}
