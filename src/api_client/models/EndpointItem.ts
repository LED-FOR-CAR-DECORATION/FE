/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type EndpointItem = {
    method?: string;
    uri?: string;
    count?: number;
    avgLatencyMs?: number;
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

