/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Latency fields and errorRate are null when the period had no requests
 */
export type Point = {
    periodStart?: string;
    requestCount?: number;
    requestsPerMinute?: number;
    avgLatencyMs?: number;
    p50LatencyMs?: number;
    p95LatencyMs?: number;
    p99LatencyMs?: number;
    maxLatencyMs?: number;
    clientErrors?: number;
    serverErrors?: number;
    errorRate?: number;
};

