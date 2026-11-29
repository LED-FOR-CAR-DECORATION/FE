/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyRevenuePoint } from './DailyRevenuePoint';
import type { KpiSummary } from './KpiSummary';
import type { LowStockLedItem } from './LowStockLedItem';
import type { RevenueCategoryItem } from './RevenueCategoryItem';
import type { TopProductItem } from './TopProductItem';
import type { WarrantyAlertItem } from './WarrantyAlertItem';
/**
 * Aggregated operational metrics and business performance overview for managers and administrators
 */
export type ManagerKpiOverviewResponse = {
    /**
     * Summary of revenue performance, stock status, and pending approval queues
     */
    kpiSummary?: KpiSummary;
    /**
     * Breakdown of revenue and units sold across the 5 core business categories
     */
    revenueByCategory?: Array<RevenueCategoryItem>;
    /**
     * Top 5 best-selling products by quantity sold in the selected period
     */
    topSellingProducts?: Array<TopProductItem>;
    /**
     * Detailed list of LED hardware models with critically low inventory levels
     */
    lowStockLeds?: Array<LowStockLedItem>;
    /**
     * Up to 5 open warranty claims (PENDING first, then APPROVED) awaiting manager action
     */
    warrantyAlerts?: Array<WarrantyAlertItem>;
    /**
     * Daily revenue breakdown across the selected reporting month
     */
    dailyRevenue?: Array<DailyRevenuePoint>;
};

