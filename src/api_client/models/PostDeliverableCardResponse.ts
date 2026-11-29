/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CommissionMessageResponse } from './CommissionMessageResponse';
/**
 * Response returned after staff approves a designer draft and posts a Deliverable Card to the customer chat
 */
export type PostDeliverableCardResponse = {
    /**
     * Unique commission request identifier
     */
    commissionId: number;
    /**
     * Updated commission lifecycle status, transitioned to PREVIEW_DELIVERED
     */
    commissionStatus: PostDeliverableCardResponse.commissionStatus;
    /**
     * Identifier of the approved draft submission
     */
    approvedSubmissionId: number;
    /**
     * Version number of the approved draft
     */
    versionNumber: number;
    /**
     * Updated status of the approved draft submission
     */
    submissionStatus: PostDeliverableCardResponse.submissionStatus;
    /**
     * UTC timestamp when the commission auto-completes if the customer takes no action (+7 days)
     */
    autoCompleteAt: string;
    /**
     * Persisted DELIVERABLE_CARD chat message broadcast to the commission chat room
     */
    deliverableCard: CommissionMessageResponse;
};
export namespace PostDeliverableCardResponse {
    /**
     * Updated commission lifecycle status, transitioned to PREVIEW_DELIVERED
     */
    export enum commissionStatus {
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
     * Updated status of the approved draft submission
     */
    export enum submissionStatus {
        PENDING_STAFF_REVIEW = 'PENDING_STAFF_REVIEW',
        STAFF_REJECTED = 'STAFF_REJECTED',
        STAFF_APPROVED = 'STAFF_APPROVED',
        CUSTOMER_ACCEPTED = 'CUSTOMER_ACCEPTED',
    }
}

