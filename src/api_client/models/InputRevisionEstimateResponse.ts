/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Result of applying a revision delivery estimate
 */
export type InputRevisionEstimateResponse = {
    /**
     * Commission request ID
     */
    commissionId: number;
    /**
     * Commission status after the estimate
     */
    status: InputRevisionEstimateResponse.status;
    /**
     * Revision request being worked on
     */
    revisionRequestId: number;
    /**
     * 1-based revision sequence number
     */
    revisionNumber: number;
    /**
     * Estimated hours to deliver the revised draft
     */
    estimatedHours: number;
    /**
     * Who set the estimate
     */
    estimateSource: InputRevisionEstimateResponse.estimateSource;
    /**
     * Designer's internal delivery deadline (commission sla_due_at), UTC
     */
    slaDueAt: string;
    /**
     * Delivery deadline shown to the customer (slaDueAt + 24h buffer), UTC
     */
    customerDeliveryDeadline: string;
    /**
     * When the estimate was applied, UTC
     */
    estimatedAt: string;
};
export namespace InputRevisionEstimateResponse {
    /**
     * Commission status after the estimate
     */
    export enum status {
        PENDING_REVIEW = 'PENDING_REVIEW',
        PENDING_PAYMENT = 'PENDING_PAYMENT',
        PAID = 'PAID',
        IN_PROGRESS = 'IN_PROGRESS',
        INTERNAL_REVIEW = 'INTERNAL_REVIEW',
        INTERNAL_REVISION_REQUIRED = 'INTERNAL_REVISION_REQUIRED',
        PREVIEW_DELIVERED = 'PREVIEW_DELIVERED',
        AWAITING_EXTRA_PAYMENT = 'AWAITING_EXTRA_PAYMENT',
        AWAITING_ESTIMATE = 'AWAITING_ESTIMATE',
        COMPLETED = 'COMPLETED',
        CANCELLED = 'CANCELLED',
        EXPIRED = 'EXPIRED',
    }
    /**
     * Who set the estimate
     */
    export enum estimateSource {
        DESIGNER = 'DESIGNER',
        SYSTEM_DEFAULT = 'SYSTEM_DEFAULT',
    }
}

