/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseManagerKpiOverviewResponse } from '../models/ApiResponseManagerKpiOverviewResponse';
import type { ApiResponseManagerOrderAuditDetailResponse } from '../models/ApiResponseManagerOrderAuditDetailResponse';
import type { ApiResponseManagerRevenueDrilldownResponse } from '../models/ApiResponseManagerRevenueDrilldownResponse';
import type { ManagerDashboardFilterRequest } from '../models/ManagerDashboardFilterRequest';
import type { ManagerRevenueDrilldownRequest } from '../models/ManagerRevenueDrilldownRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ManagerDashboardService {
    /**
     * Drill down into orders & commissions backing dashboard revenue metrics
     * Returns the exact orders, line items, and commissions contributing to total revenue, a specific category, or a specific top-selling product within the reporting month.
     * @param request
     * @returns ApiResponseManagerRevenueDrilldownResponse OK
     * @throws ApiError
     */
    public static getRevenueSources(
        request: ManagerRevenueDrilldownRequest,
    ): CancelablePromise<ApiResponseManagerRevenueDrilldownResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/dashboard/revenue-sources',
            query: {
                'request': request,
            },
        });
    }
    /**
     * Get full order audit detail for manager dashboard drill-down
     * Retrieves full line items, shipping fee, subtotal, total amount, and payment transaction status for a specific order referenced in dashboard revenue analytics.
     * @param orderId
     * @returns ApiResponseManagerOrderAuditDetailResponse OK
     * @throws ApiError
     */
    public static getOrderAuditDetail(
        orderId: number,
    ): CancelablePromise<ApiResponseManagerOrderAuditDetailResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/dashboard/revenue-sources/orders/{orderId}',
            path: {
                'orderId': orderId,
            },
        });
    }
    /**
     * Get manager operations KPI & analytics overview
     * Retrieves an aggregated business KPI overview, including total revenue with like-for-like month-to-date (MTD) comparison, 5-category revenue breakdown (Hardware, Commission, Bundle, Character, Subscription), top 5 best-selling products, operational queue counts, and critically low LED stock models.
     * @param request
     * @param refresh
     * @returns ApiResponseManagerKpiOverviewResponse Manager operational overview retrieved successfully
     * @throws ApiError
     */
    public static getKpiOverview(
        request: ManagerDashboardFilterRequest,
        refresh: boolean = false,
    ): CancelablePromise<ApiResponseManagerKpiOverviewResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/dashboard/kpi',
            query: {
                'request': request,
                'refresh': refresh,
            },
            errors: {
                400: `Bad Request: invalid month or comparison format`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller lacks MANAGER/ADMIN role or internal account is suspended`,
                500: `Internal server error`,
            },
        });
    }
}
