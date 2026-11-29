/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Latency fields and errorRate are null when there were no requests
 */
export type Stats = {
    requestCount?: number;
    /**
     * Requests divided by the minutes covered
     */
    requestsPerMinute?: number;
    avgLatencyMs?: number;
    p50LatencyMs?: number;
    p95LatencyMs?: number;
    p99LatencyMs?: number;
    maxLatencyMs?: number;
    clientErrors?: number;
    serverErrors?: number;
    /**
     * Server errors (5xx) divided by requests, from 0 to 1
     */
    errorRate?: number;
};

