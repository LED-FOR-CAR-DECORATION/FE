/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Customer revision brief agreed through a Revision Brief Card
 */
export type ManagementCommissionRevisionRequestItem = {
    /**
     * Revision request identifier
     */
    revisionRequestId: number;
    /**
     * Revision Brief Card chat message ID
     */
    messageId: number;
    /**
     * 1-based revision sequence number
     */
    revisionNumber: number;
    /**
     * What the customer wants changed
     */
    description: string;
    /**
     * Whether the revision consumed free revision quota
     */
    usesFreeQuota: boolean;
    /**
     * Extra revision fee in VND (0 for free revisions)
     */
    revisionFee: number;
    /**
     * Revision request lifecycle status
     */
    status: ManagementCommissionRevisionRequestItem.status;
    /**
     * Timestamp when the customer confirmed the brief
     */
    confirmedAt?: string | null;
    /**
     * Timestamp when the extra revision fee was paid
     */
    paidAt?: string | null;
    /**
     * Estimated hours to deliver the revision; null until estimated
     */
    estimatedHours?: number | null;
    /**
     * Who set the estimate
     */
    estimateSource?: ManagementCommissionRevisionRequestItem.estimateSource;
    /**
     * Designer's internal delivery deadline for this revision
     */
    designerDueAt?: string | null;
    /**
     * Delivery deadline shown to the customer (designer deadline + 24h)
     */
    customerDueAt?: string | null;
    /**
     * Timestamp when a preview answering this revision was delivered
     */
    completedAt?: string | null;
    /**
     * Timestamp when the brief was posted
     */
    createdAt: string;
};
export namespace ManagementCommissionRevisionRequestItem {
    /**
     * Revision request lifecycle status
     */
    export enum status {
        PENDING = 'PENDING',
        AWAITING_PAYMENT = 'AWAITING_PAYMENT',
        CONFIRMED = 'CONFIRMED',
        IN_PROGRESS = 'IN_PROGRESS',
        COMPLETED = 'COMPLETED',
        SUPERSEDED = 'SUPERSEDED',
    }
    /**
     * Who set the estimate
     */
    export enum estimateSource {
        DESIGNER = 'DESIGNER',
        SYSTEM_DEFAULT = 'SYSTEM_DEFAULT',
    }
}

