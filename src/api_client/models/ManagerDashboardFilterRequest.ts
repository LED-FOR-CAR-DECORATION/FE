/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Query parameters for retrieving manager operations KPI and analytics overview
 */
export type ManagerDashboardFilterRequest = {
    /**
     * Reporting target month in YYYY-MM format. Defaults to current month if omitted.
     */
    month?: string;
    /**
     * Comparison reference month in YYYY-MM format. Defaults to previous month if omitted.
     */
    compareWith?: string;
};

