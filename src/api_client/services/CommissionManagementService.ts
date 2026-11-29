/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponse } from '../models/ApiResponse';
import type { ApiResponseCommissionMessageResponse } from '../models/ApiResponseCommissionMessageResponse';
import type { ApiResponseInputRevisionEstimateResponse } from '../models/ApiResponseInputRevisionEstimateResponse';
import type { ApiResponseListDesignerOption } from '../models/ApiResponseListDesignerOption';
import type { ApiResponseListStaffConversationItem } from '../models/ApiResponseListStaffConversationItem';
import type { ApiResponseReassignCommissionResponse } from '../models/ApiResponseReassignCommissionResponse';
import type { ApproveCommissionResponse } from '../models/ApproveCommissionResponse';
import type { AssignCommissionRequest } from '../models/AssignCommissionRequest';
import type { CommissionConversationFilterRequest } from '../models/CommissionConversationFilterRequest';
import type { DesignerCommissionQueueFilterRequest } from '../models/DesignerCommissionQueueFilterRequest';
import type { InputRevisionEstimateRequest } from '../models/InputRevisionEstimateRequest';
import type { ManagementCommissionDetailResponse } from '../models/ManagementCommissionDetailResponse';
import type { PostDeliverableCardResponse } from '../models/PostDeliverableCardResponse';
import type { PostRevisionCardRequest } from '../models/PostRevisionCardRequest';
import type { ReassignCommissionRequest } from '../models/ReassignCommissionRequest';
import type { RejectCommissionDraftRequest } from '../models/RejectCommissionDraftRequest';
import type { RejectCommissionRequest } from '../models/RejectCommissionRequest';
import type { StaffCommissionQueueFilterRequest } from '../models/StaffCommissionQueueFilterRequest';
import type { StaffCommissionQueueResponse } from '../models/StaffCommissionQueueResponse';
import type { UploadCommissionDraftRequest } from '../models/UploadCommissionDraftRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CommissionManagementService {
    /**
     * Post a revision brief card (CMS-19)
     * The assigned staff proposes a free or paid revision while the commission remains PREVIEW_DELIVERED.
     * @param id
     * @param requestBody
     * @returns ApiResponseCommissionMessageResponse Revision card created
     * @throws ApiError
     */
    public static post(
        id: number,
        requestBody: PostRevisionCardRequest,
    ): CancelablePromise<ApiResponseCommissionMessageResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/revision-card',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid ID or brief`,
                401: `Authentication required`,
                403: `Assigned STAFF required`,
                404: `Commission not found`,
                409: `Commission is not PREVIEW_DELIVERED`,
            },
        });
    }
    /**
     * Reject designer draft internally (CMS-16)
     * Allows assigned staff (or manager/admin) to reject a designer's draft internally during INTERNAL_REVIEW. Marks the draft STAFF_REJECTED, consumes 0 customer revision quota, and transitions the commission to INTERNAL_REVISION_REQUIRED.
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponse Draft rejected internally and commission transitioned to INTERNAL_REVISION_REQUIRED
     * @throws ApiError
     */
    public static rejectCommissionDraft(
        id: number,
        requestBody: RejectCommissionDraftRequest,
    ): CancelablePromise<ApiResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/reviews',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request - Validation failure (blank reviewNote or non-positive IDs)`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller lacks STAFF/MANAGER/ADMIN role or ticket is locked by another staff member`,
                404: `Commission request or pending draft submission not found`,
                409: `Conflict - Commission is not in INTERNAL_REVIEW status or submission is not PENDING_STAFF_REVIEW`,
            },
        });
    }
    /**
     * Reject an initial commission request (CMS-08)
     * Allows assigned staff or manager/admin to reject an unfeasible or inappropriate commission request in PENDING_REVIEW status, providing a mandatory rejection reason and transitioning status to CANCELLED.
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponse Commission request successfully rejected and cancelled
     * @throws ApiError
     */
    public static rejectCommission(
        id: number,
        requestBody: RejectCommissionRequest,
    ): CancelablePromise<ApiResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/reject',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request - Validation failure (blank rejection reason or invalid ID)`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not STAFF/MANAGER/ADMIN, or ticket is locked by another staff member`,
                404: `Commission request not found`,
                409: `Conflict - Commission request is not in PENDING_REVIEW status`,
            },
        });
    }
    /**
     * Upload graphic commission draft submission (CMS-15)
     * Allows the assigned DESIGNER to submit an artwork draft version (COMMISSION_SUBMISSION) using an image uploaded via MED-01 (purpose COMMISSION_DRAFT). Transitions commission status from IN_PROGRESS or INTERNAL_REVISION_REQUIRED to INTERNAL_REVIEW.
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponse Draft submission created and commission transitioned to INTERNAL_REVIEW
     * @throws ApiError
     */
    public static uploadCommissionDraft(
        id: number,
        requestBody: UploadCommissionDraftRequest,
    ): CancelablePromise<ApiResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/drafts',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request - Validation failure (blank imageUrl, invalid ID, or unauthorized MED-01 URL domain)`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller does not have DESIGNER role or is not the assigned designer for this commission`,
                404: `Commission request not found`,
                409: `Conflict - Commission request is not in IN_PROGRESS or INTERNAL_REVISION_REQUIRED status`,
            },
        });
    }
    /**
     * Approve draft and post Deliverable Card to customer chat (CMS-17)
     * Allows the assigned STAFF (or MANAGER/ADMIN override) to approve the Designer's latest draft pending staff review. Marks the draft STAFF_APPROVED, inserts a DELIVERABLE_CARD message into the commission chat, sets auto_complete_at to now + 7 days and transitions the commission from INTERNAL_REVIEW to PREVIEW_DELIVERED.
     * @param id Unique commission request identifier
     * @returns PostDeliverableCardResponse Draft approved and Deliverable Card posted; commission transitioned to PREVIEW_DELIVERED
     * @throws ApiError
     */
    public static postDeliverableCard(
        id: number,
    ): CancelablePromise<PostDeliverableCardResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/deliverable-card',
            path: {
                'id': id,
            },
            errors: {
                400: `Bad Request - Invalid commission ID`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not STAFF/MANAGER/ADMIN, or ticket is locked by another staff member`,
                404: `Commission request not found`,
                409: `Conflict - Commission is not in INTERNAL_REVIEW status or has no draft pending staff review`,
            },
        });
    }
    /**
     * Assign a paid commission ticket to an internal Designer (CMS-13)
     * Allows assigned staff or manager/admin to assign a PAID commission to an active DESIGNER. Sets sla_due_at (+72h) and transitions status to IN_PROGRESS.
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponse Commission successfully assigned to designer
     * @throws ApiError
     */
    public static assignCommission(
        id: number,
        requestBody: AssignCommissionRequest,
    ): CancelablePromise<ApiResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/assign',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request - Validation failure or target employee is not an active designer`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not STAFF/MANAGER/ADMIN, or ticket is locked by another staff member`,
                404: `Commission request not found`,
                409: `Conflict - Commission request is not in PAID status`,
            },
        });
    }
    /**
     * Approve commission request and open payment
     * Approves a customer artwork design request in PENDING_REVIEW state, locks assigned staff, sets quote expiration (+72h), initializes a SePay VietQR payment session, and transitions state to PENDING_PAYMENT.
     * @param id Unique commission request identifier
     * @returns ApproveCommissionResponse Commission approved successfully and payment opened
     * @throws ApiError
     */
    public static approveCommission(
        id: number,
    ): CancelablePromise<ApproveCommissionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/{id}/approve',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid commission identifier (e.g. id <= 0)`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not STAFF/MANAGER/ADMIN, or ticket is locked by another staff member`,
                404: `Commission request not found`,
                409: `Conflict - Commission request is not in PENDING_REVIEW status`,
            },
        });
    }
    /**
     * Manually reassign a commission ticket (CMS-25)
     * MANAGER/ADMIN override of the assigned staff member and/or designer; the status never changes. Staff can be reassigned in any non-terminal status; a designer only once one is assigned (IN_PROGRESS through AWAITING_ESTIMATE). A new designer gets a fresh deadline (now + 72h while drafting, now + 24h while AWAITING_ESTIMATE) and the overdue flag is cleared. A SYSTEM chat message without names or reason is posted when the chat is open; the reason is only logged.
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponseReassignCommissionResponse Commission reassigned
     * @throws ApiError
     */
    public static reassign(
        id: number,
        requestBody: ReassignCommissionRequest,
    ): CancelablePromise<ApiResponseReassignCommissionResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/commissions/{id}/reassign',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid id or body (no target, blank reason), target already assigned, or target is not an active STAFF/DESIGNER`,
                401: `Authentication required`,
                403: `Caller is not a MANAGER or ADMIN`,
                404: `Commission not found`,
                409: `Commission is COMPLETED/CANCELLED/EXPIRED, or a designer can't be reassigned in its status`,
            },
        });
    }
    /**
     * Input revision delivery estimate (CMS-24)
     * The assigned DESIGNER estimates the confirmed revision in hours (1..72, BR-FL3-14). Sets sla_due_at to now + estimate, moves the revision request and the commission from AWAITING_ESTIMATE to IN_PROGRESS, and posts a SYSTEM chat message telling the customer the delivery deadline (estimate + 24h buffer).
     * @param id Unique commission request identifier
     * @param requestBody
     * @returns ApiResponseInputRevisionEstimateResponse Estimate applied; commission is IN_PROGRESS
     * @throws ApiError
     */
    public static inputEstimate(
        id: number,
        requestBody: InputRevisionEstimateRequest,
    ): CancelablePromise<ApiResponseInputRevisionEstimateResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/commissions/{id}/estimate',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid ID, or estimatedHours missing or outside 1..72`,
                401: `Authentication required`,
                403: `Caller is not a DESIGNER or not the assigned designer`,
                404: `Commission not found`,
                409: `Commission is not AWAITING_ESTIMATE or has no confirmed revision request`,
            },
        });
    }
    /**
     * View staff commission queue
     * Retrieves a paginated list of custom artwork commission requests across all customers with global visibility, supporting filtering by status across all 13 states and sorting by submission date.
     * @param filterRequest
     * @returns StaffCommissionQueueResponse Staff commission queue retrieved successfully
     * @throws ApiError
     */
    public static getStaffCommissionQueue(
        filterRequest: StaffCommissionQueueFilterRequest,
    ): CancelablePromise<StaffCommissionQueueResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions',
            query: {
                'filterRequest': filterRequest,
            },
            errors: {
                400: `Invalid filter parameters (e.g. invalid page index, size, or sort direction)`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not permitted (requires STAFF, MANAGER, or ADMIN)`,
            },
        });
    }
    /**
     * View management commission details
     * Retrieves complete management details for a commission ticket, including full internal draft submission history, customer details, assignment info, SLA timestamps, and active payment code. Restricted to STAFF, MANAGER, ADMIN, or the assigned DESIGNER.
     * @param id Unique commission request identifier
     * @returns ManagementCommissionDetailResponse Management commission details retrieved successfully
     * @throws ApiError
     */
    public static getManagementCommissionDetail(
        id: number,
    ): CancelablePromise<ManagementCommissionDetailResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid commission identifier (e.g. id <= 0)`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not permitted or designer is not assigned to this ticket`,
                404: `Commission request not found`,
            },
        });
    }
    /**
     * List active designers for Commission assignment
     * @param search
     * @param page
     * @param size
     * @returns ApiResponseListDesignerOption OK
     * @throws ApiError
     */
    public static listDesigners(
        search?: string,
        page?: number,
        size?: number,
    ): CancelablePromise<ApiResponseListDesignerOption> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/designers',
            query: {
                'search': search,
                'page': page,
                'size': size,
            },
        });
    }
    /**
     * List commission chat conversations (PERF-03)
     * Paginated internal inbox: chat-readable commissions (paid/active or COMPLETED), most recently updated first, each with its latest chat message. assigned=true limits to conversations assigned to the caller.
     * @param filterRequest
     * @returns ApiResponseListStaffConversationItem OK
     * @throws ApiError
     */
    public static listConversations(
        filterRequest: CommissionConversationFilterRequest,
    ): CancelablePromise<ApiResponseListStaffConversationItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/conversations',
            query: {
                'filterRequest': filterRequest,
            },
        });
    }
    /**
     * View designer commission queue (CMS-14)
     * Retrieves a paginated list of commission requests assigned specifically to the authenticated designer, with optional filtering by status and sorting by submission date.
     * @param filterRequest
     * @returns ApiResponse Designer commission queue retrieved successfully
     * @throws ApiError
     */
    public static getDesignerCommissionQueue(
        filterRequest: DesignerCommissionQueueFilterRequest,
    ): CancelablePromise<ApiResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/assigned',
            query: {
                'filterRequest': filterRequest,
            },
            errors: {
                400: `Bad Request - Invalid pagination or filter parameters`,
                401: `Unauthorized - Missing or expired bearer token`,
                403: `Forbidden - Caller role is not DESIGNER`,
            },
        });
    }
}
