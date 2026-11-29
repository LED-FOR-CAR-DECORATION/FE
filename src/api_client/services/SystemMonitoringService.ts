/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseLiveSystemMetricsResponse } from '../models/ApiResponseLiveSystemMetricsResponse';
import type { ApiResponseMetricsHistoryResponse } from '../models/ApiResponseMetricsHistoryResponse';
import type { LiveSystemMetricsRequest } from '../models/LiveSystemMetricsRequest';
import type { MetricsHistoryRequest } from '../models/MetricsHistoryRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SystemMonitoringService {
    /**
     * Get live system metrics
     * Returns API traffic, latency (avg, p50/p95/p99, max), error counts and the busiest or slowest endpoints over the last 5, 15 or 60 completed minutes, plus current database, Redis and JVM health. Figures come from the in-memory per-minute snapshots of the instance that serves the request and reset when it restarts. Percentiles are estimated from fixed latency buckets (BR-GEN-26). Intended to be polled every 10-15 seconds.
     * @param request
     * @returns ApiResponseLiveSystemMetricsResponse Live metrics retrieved successfully. Components that are unreachable are reported as DOWN.
     * @throws ApiError
     */
    public static getLiveMetrics(
        request: LiveSystemMetricsRequest,
    ): CancelablePromise<ApiResponseLiveSystemMetricsResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/system/metrics',
            query: {
                'request': request,
            },
            errors: {
                400: `Bad Request: invalid window, sort or limit`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller is not an ADMIN (BR-GEN-22)`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * Get metrics history
     * Returns API performance over a range of up to 30 days, grouped into 1m, 5m, 15m, 1h or 1d periods (1d follows calendar days in Asia/Ho_Chi_Minh), for the whole system or one method/route. Figures add up the stored per-minute summaries of every backend instance. Periods without traffic are included with zero counts. The current, unfinished minute is never included. Percentiles are estimated from fixed latency buckets (BR-GEN-26).
     * @param request
     * @returns ApiResponseMetricsHistoryResponse Metrics history retrieved successfully
     * @throws ApiError
     */
    public static getMetricsHistory(
        request: MetricsHistoryRequest,
    ): CancelablePromise<ApiResponseMetricsHistoryResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/system/metrics/history',
            query: {
                'request': request,
            },
            errors: {
                400: `Bad Request: missing or malformed parameters (VALIDATION_FAILED), or a range that is reversed, older than 30 days, in the future or would produce more than 1,500 points (INVALID_METRICS_RANGE)`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller is not an ADMIN (BR-GEN-22)`,
                500: `Internal server error`,
            },
        });
    }
}
