/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { EndpointItem } from './EndpointItem';
import type { Filter } from './Filter';
import type { Point } from './Point';
import type { Stats } from './Stats';
/**
 * API performance over a time range, from stored per-minute summaries of all backend instances
 */
export type MetricsHistoryResponse = {
    /**
     * Start of the first period
     */
    from?: string;
    /**
     * End of the range (exclusive); never later than the start of the current minute
     */
    to?: string;
    interval?: MetricsHistoryResponse.interval;
    filter?: Filter;
    /**
     * Figures over the whole range
     */
    summary?: Stats;
    /**
     * One point per period, oldest first. Periods without traffic have zero counts and null latencies.
     */
    points?: Array<Point>;
    /**
     * Top 10 endpoints by p95 latency over the range. Empty when filtering by uri.
     */
    topEndpoints?: Array<EndpointItem>;
};
export namespace MetricsHistoryResponse {
    export enum interval {
        _1M = '1m',
        _5M = '5m',
        _15M = '15m',
        _1H = '1h',
        _1D = '1d',
    }
}

