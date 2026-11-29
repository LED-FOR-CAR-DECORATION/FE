/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { RevenueSourceItem } from './RevenueSourceItem';
/**
 * Traceable revenue drill-down listing exact orders and commissions backing a dashboard metric
 */
export type ManagerRevenueDrilldownResponse = {
    /**
     * Reporting month (YYYY-MM)
     */
    month?: string;
    /**
     * Drill-down scope type: ALL, CATEGORY, or PRODUCT
     */
    scopeType?: string;
    /**
     * Human-readable Vietnamese scope label
     */
    scopeLabel?: string;
    /**
     * Category code when scoped by category or product
     */
    category?: string;
    /**
     * Product ID when scoped by a specific product
     */
    productId?: number;
    /**
     * Inclusive reporting period start timestamp (UTC)
     */
    periodStart?: string;
    /**
     * Inclusive reporting period end timestamp (UTC)
     */
    periodEnd?: string;
    /**
     * Exact total revenue summed across returned sources
     */
    totalRevenue?: number;
    /**
     * Total units summed across returned sources
     */
    totalUnits?: number;
    /**
     * Count of unique contributing orders or commissions
     */
    distinctSourceCount?: number;
    /**
     * Chronological list of orders/commissions contributing to this metric
     */
    items?: Array<RevenueSourceItem>;
};

