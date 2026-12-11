/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Revenue and unit volume by commercial category
 */
export type RevenueCategoryItem = {
    /**
     * Business category code (HARDWARE, COMMISSION, Bundle, CHARACTER, SUBSCRIPTION)
     */
    category?: string;
    /**
     * Revenue collected from this category in VND
     */
    revenue?: number;
    /**
     * Percentage share of total period revenue
     */
    percentage?: number;
    /**
     * Hex color code for direct charting in UI
     */
    color?: string;
    /**
     * Total volume or units sold in this category
     */
    unitCount?: number;
};

