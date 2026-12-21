/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Query parameters for drilling down into orders and commissions backing manager dashboard revenue metrics
 */
export type ManagerRevenueDrilldownRequest = {
    /**
     * Reporting target month in YYYY-MM format. Defaults to current month if omitted.
     */
    month?: string;
    /**
     * Optional revenue category filter: ALL, HARDWARE, COMMISSION, BUNDLE, CHARACTER, SUBSCRIPTION
     */
    category?: string;
    /**
     * Optional store product ID to inspect exact orders for a top-selling product
     */
    productId?: number;
};

