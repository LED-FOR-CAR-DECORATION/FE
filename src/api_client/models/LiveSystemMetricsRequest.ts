/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Query parameters for the live system metrics view
 */
export type LiveSystemMetricsRequest = {
    /**
     * Time range ending at the latest completed minute
     */
    window?: LiveSystemMetricsRequest.window;
    /**
     * Field the endpoint list is sorted by, highest first
     */
    sort?: LiveSystemMetricsRequest.sort;
    /**
     * Maximum number of endpoints returned
     */
    limit?: number;
};
export namespace LiveSystemMetricsRequest {
    /**
     * Time range ending at the latest completed minute
     */
    export enum window {
        _5M = '5m',
        _15M = '15m',
        _60M = '60m',
    }
    /**
     * Field the endpoint list is sorted by, highest first
     */
    export enum sort {
        COUNT = 'count',
        AVG_MS = 'avgMs',
        P95MS = 'p95Ms',
        ERROR_RATE = 'errorRate',
    }
}

