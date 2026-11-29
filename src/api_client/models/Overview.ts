/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Totals across all recorded endpoints. Latency fields and errorRate are null when there were no requests.
 */
export type Overview = {
    totalRequests?: number;
    requestsPerMinute?: number;
    avgLatencyMs?: number;
    p50LatencyMs?: number;
    p95LatencyMs?: number;
    p99LatencyMs?: number;
    maxLatencyMs?: number;
    clientErrorCount?: number;
    serverErrorCount?: number;
    /**
     * Server errors (5xx) divided by all requests, from 0 to 1
     */
    errorRate?: number;
};

