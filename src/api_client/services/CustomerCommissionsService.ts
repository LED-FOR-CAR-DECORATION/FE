/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseCommissionMessageResponse } from '../models/ApiResponseCommissionMessageResponse';
import type { ApiResponseCustomerCommissionDetailResponse } from '../models/ApiResponseCustomerCommissionDetailResponse';
import type { ApiResponseListCommissionMessageResponse } from '../models/ApiResponseListCommissionMessageResponse';
import type { ApiResponseListCustomerCommissionSummaryItem } from '../models/ApiResponseListCustomerCommissionSummaryItem';
import type { ApiResponseListCustomerConversationItem } from '../models/ApiResponseListCustomerConversationItem';
import type { ApproveDeliverableCardResponse } from '../models/ApproveDeliverableCardResponse';
import type { CommissionConversationFilterRequest } from '../models/CommissionConversationFilterRequest';
import type { CustomerCommissionDetailResponse } from '../models/CustomerCommissionDetailResponse';
import type { CustomerCommissionFilterRequest } from '../models/CustomerCommissionFilterRequest';
import type { SendCommissionMessageRequest } from '../models/SendCommissionMessageRequest';
import type { SubmitCommissionRequest } from '../models/SubmitCommissionRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CustomerCommissionsService {
    /**
     * Submit custom commission request
     * Submits a new custom artwork commission request using a preset (BASIC, ADVANCED) or CUSTOM configurator, validating rule constraints, snapshotting pricing breakdown, auto-assigning staff, and saving reference attachments.
     * @param requestBody
     * @returns CustomerCommissionDetailResponse Commission request submitted successfully and queued as PENDING_REVIEW
     * @throws ApiError
     */
    public static submitCommission(
        requestBody: SubmitCommissionRequest,
    ): CancelablePromise<CustomerCommissionDetailResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/commissions',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Validation failed, invalid rule selection, or preset mismatch`,
                401: `Missing, expired, or invalid JWT access token`,
                403: `Access denied: caller does not possess the CUSTOMER role`,
                404: `Specified pricing tier or rule config/option not found or inactive`,
                500: `Unexpected internal server failure`,
            },
        });
    }
    /**
     * List commission chat messages
     * Retrieves chronological messages (`TEXT`, `IMAGE`, `DELIVERABLE_CARD`, `EXTRA_FEE_CARD`, `SYSTEM`) in the commission chat room once status is at least `PAID`. Restricted to the owning `CUSTOMER` or `STAFF`/`MANAGER`/`ADMIN`.
     *
     * **WebSocket Pairing:** Connect to `ws://<host>/ws` with STOMP header `Authorization: Bearer <token>`
     * and subscribe to `/topic/commissions/{id}`. Note that WebSocket frames deliver `CommissionMessageResponse`
     * directly without the `{ "data": ... }` REST envelope.
     *
     * @param id Unique commission request identifier
     * @param after PERF-04: only messages with messageId greater than this (catch-up after reconnect)
     * @param before PERF-04: only messages with messageId lower than this (load older page); ignored when after is set
     * @param limit PERF-04: page size for after/before (1-200, default 50); ignored without after/before
     * @returns ApiResponseListCommissionMessageResponse OK
     * @throws ApiError
     */
    public static listCommissionMessages(
        id: number,
        after?: number,
        before?: number,
        limit?: number,
    ): CancelablePromise<ApiResponseListCommissionMessageResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/commissions/{id}/messages',
            path: {
                'id': id,
            },
            query: {
                'after': after,
                'before': before,
                'limit': limit,
            },
        });
    }
    /**
     * Send commission chat message
     * Persists a `TEXT` or `IMAGE` message in an active commission chat room (`PAID` through `AWAITING_ESTIMATE`)
     * and broadcasts the saved `CommissionMessageResponse` payload to STOMP subscribers on `/topic/commissions/{id}`.
     *
     * **WebSocket Pairing:** Connect to `ws://<host>/ws` with STOMP header `Authorization: Bearer <token>`
     * and subscribe to `/topic/commissions/{id}`. Note that WebSocket frames deliver `CommissionMessageResponse`
     * directly without the `{ "data": ... }` REST envelope.
     *
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponseCommissionMessageResponse OK
     * @throws ApiError
     */
    public static sendCommissionMessage(
        id: number,
        requestBody: SendCommissionMessageRequest,
    ): CancelablePromise<ApiResponseCommissionMessageResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/commissions/{id}/messages',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Approve Deliverable Card and complete commission (CMS-18)
     * Allows the owning `CUSTOMER` to approve the Deliverable Card currently delivered in the commission chat.
     * Marks the delivered submission `CUSTOMER_ACCEPTED` (card accepted), records it as `approvedSubmissionId`,
     * clears the auto-complete countdown, transitions the commission from `PREVIEW_DELIVERED` to `COMPLETED`,
     * posts a `SYSTEM` chat message and publishes `CommissionCompletedEvent`.
     *
     * @param id Unique commission request identifier
     * @returns ApproveDeliverableCardResponse Deliverable Card approved; commission transitioned to COMPLETED
     * @throws ApiError
     */
    public static approveDeliverableCard(
        id: number,
    ): CancelablePromise<ApproveDeliverableCardResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/commissions/{id}/deliverable-card/approve',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid or non-positive commission id path parameter`,
                401: `Missing, expired, or invalid JWT access token`,
                403: `Caller does not hold the CUSTOMER role or does not own the commission (COMMISSION_OWNERSHIP_MISMATCH)`,
                404: `Commission request not found (COMMISSION_NOT_FOUND)`,
                409: `Commission is not PREVIEW_DELIVERED (e.g. already COMPLETED) or has no delivered preview awaiting approval (INVALID_COMMISSION_STATUS_TRANSITION)`,
            },
        });
    }
    /**
     * View personal commission request details
     * Retrieves the complete customer-facing detail view of a commission request owned by the authenticated CUSTOMER account, including requirements, snapshotted pricing breakdown, reference attachments, `activePaymentCode` when payment is pending, and Staff-approved delivered previews (excluding unapproved internal Designer drafts).
     * @param id Unique commission request identifier
     * @returns ApiResponseCustomerCommissionDetailResponse Commission request details retrieved successfully
     * @throws ApiError
     */
    public static getMyCommissionDetail(
        id: number,
    ): CancelablePromise<ApiResponseCustomerCommissionDetailResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/commissions/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid or non-positive commission id path parameter`,
                401: `Missing, expired, or invalid JWT access token`,
                403: `Caller does not hold the CUSTOMER role or does not own the requested commission`,
                404: `Commission request does not exist`,
                500: `Unexpected internal server error`,
            },
        });
    }
    /**
     * List personal commission requests
     * Retrieves a paginated list of custom artwork commission requests owned by the authenticated CUSTOMER account, supporting optional status filtering and sorting by submission date (`createdAt` ASC or DESC).
     * @param filter
     * @returns ApiResponseListCustomerCommissionSummaryItem Paginated list of personal commission requests retrieved successfully
     * @throws ApiError
     */
    public static listMyCommissions(
        filter: CustomerCommissionFilterRequest,
    ): CancelablePromise<ApiResponseListCustomerCommissionSummaryItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/commissions/my',
            query: {
                'filter': filter,
            },
            errors: {
                400: `Invalid pagination, status enum, or sortDirection query parameter`,
                401: `Missing, expired, or invalid JWT access token`,
                403: `Authenticated caller does not hold the CUSTOMER role`,
                500: `Unexpected internal server error`,
            },
        });
    }
    /**
     * List my commission chat conversations (PERF-03)
     * Paginated inbox of the authenticated customer: commissions whose chat is readable (paid/active or COMPLETED), most recently updated first, each with its latest chat message. Replaces loading the full history of every conversation to show the inbox preview.
     * @param filter
     * @returns ApiResponseListCustomerConversationItem OK
     * @throws ApiError
     */
    public static listMyConversations(
        filter: CommissionConversationFilterRequest,
    ): CancelablePromise<ApiResponseListCustomerConversationItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/commissions/conversations',
            query: {
                'filter': filter,
            },
        });
    }
}
