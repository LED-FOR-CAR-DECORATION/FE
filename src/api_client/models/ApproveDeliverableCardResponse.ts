/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CommissionMessageResponse } from './CommissionMessageResponse';
/**
 * Response returned after the customer approves the Deliverable Card and the commission is completed
 */
export type ApproveDeliverableCardResponse = {
    /**
     * Unique commission request identifier
     */
    commissionId: number;
    /**
     * Updated commission lifecycle status, transitioned to COMPLETED
     */
    commissionStatus: ApproveDeliverableCardResponse.commissionStatus;
    /**
     * Identifier of the submission accepted by the customer
     */
    approvedSubmissionId: number;
    /**
     * Version number of the accepted submission
     */
    versionNumber: number;
    /**
     * Updated status of the accepted submission (Deliverable Card accepted)
     */
    submissionStatus: ApproveDeliverableCardResponse.submissionStatus;
    /**
     * UTC timestamp when the customer approved the Deliverable Card
     */
    completedAt: string;
    /**
     * SYSTEM chat message recording the approval, broadcast to the commission chat room
     */
    systemMessage: CommissionMessageResponse;
};
export namespace ApproveDeliverableCardResponse {
    /**
     * Updated commission lifecycle status, transitioned to COMPLETED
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
     * Updated status of the accepted submission (Deliverable Card accepted)
     */
    export enum submissionStatus {
        PENDING_STAFF_REVIEW = 'PENDING_STAFF_REVIEW',
        STAFF_REJECTED = 'STAFF_REJECTED',
        STAFF_APPROVED = 'STAFF_APPROVED',
        CUSTOMER_ACCEPTED = 'CUSTOMER_ACCEPTED',
    }
}

