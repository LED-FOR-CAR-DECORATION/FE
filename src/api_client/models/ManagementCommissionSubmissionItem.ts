/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Internal graphic submission version draft
 */
export type ManagementCommissionSubmissionItem = {
    /**
     * Submission identifier
     */
    submissionId: number;
    /**
     * Author designer employee ID
     */
    designerId: number;
    /**
     * Author designer employee full name
     */
    designerName?: string | null;
    /**
     * Incremental version sequence number
     */
    versionNumber: number;
    /**
     * URL of drafted graphic asset
     */
    imageUrl: string;
    /**
     * Notes attached by designer
     */
    designerNote?: string | null;
    /**
     * Optional linked COMMISSION character version ID
     */
    characterVersionId?: number | null;
    /**
     * Revision request this draft answers; null for drafts of the original request
     */
    revisionRequestId?: number | null;
    /**
     * Review status of this draft submission
     */
    status: ManagementCommissionSubmissionItem.status;
    /**
     * Reviewer staff employee ID
     */
    reviewerStaffId?: number | null;
    /**
     * Reviewer staff employee full name
     */
    reviewerStaffName?: string | null;
    /**
     * Internal review feedback notes by staff
     */
    staffReviewNote?: string | null;
    /**
     * Timestamp when staff reviewed this draft
     */
    reviewedAt?: string | null;
    /**
     * Timestamp when draft was delivered to customer
     */
    deliveredAt?: string | null;
    /**
     * Timestamp when draft was submitted by designer
     */
    createdAt: string;
};
export namespace ManagementCommissionSubmissionItem {
    /**
     * Review status of this draft submission
     */
    export enum status {
        PENDING_STAFF_REVIEW = 'PENDING_STAFF_REVIEW',
        STAFF_REJECTED = 'STAFF_REJECTED',
        STAFF_APPROVED = 'STAFF_APPROVED',
        CUSTOMER_ACCEPTED = 'CUSTOMER_ACCEPTED',
    }
}

