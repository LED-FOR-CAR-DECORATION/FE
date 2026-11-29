/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Daily revenue and order count point for monthly bar/line chart
 */
export type DailyRevenuePoint = {
    /**
     * Day of month (1..31)
     */
    day?: number;
    /**
     * Calendar date in ISO format (YYYY-MM-DD)
     */
    date?: string;
    /**
     * Total revenue generated on this day in VND
     */
    revenue?: number;
    /**
     * Total paid orders and commissions on this day
     */
    orderCount?: number;
};

