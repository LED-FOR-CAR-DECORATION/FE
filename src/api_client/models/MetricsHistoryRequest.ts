/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Query parameters for the metrics history view
 */
export type MetricsHistoryRequest = {
    /**
     * Start of the range (ISO-8601 with offset), within the last 30 days. Rounded down to the start of its period.
     */
    from: string;
    /**
     * End of the range (ISO-8601 with offset), exclusive. Times after the current minute are cut off.
     */
    to: string;
    /**
     * Period size of each point. 1d periods follow calendar days in Asia/Ho_Chi_Minh.
     */
    interval?: MetricsHistoryRequest.interval;
    /**
     * Only include this HTTP method
     */
    method?: string;
    /**
     * Only include this route template
     */
    uri?: string;
};
export namespace MetricsHistoryRequest {
    /**
     * Period size of each point. 1d periods follow calendar days in Asia/Ho_Chi_Minh.
     */
    export enum interval {
        _1M = '1m',
        _5M = '5m',
        _15M = '15m',
        _1H = '1h',
        _1D = '1d',
    }
}

