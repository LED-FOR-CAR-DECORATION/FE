/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Queue summary item for internal staff/manager review
 */
export type StaffCommissionQueueItem = {
    /**
     * Unique commission request ID
     */
    commissionId?: number;
    /**
     * Customer ID who requested the commission
     */
    customerId?: number;
    /**
     * Customer full name
     */
    customerName?: string | null;
    /**
     * Customer email address
     */
    customerEmail?: string | null;
    /**
     * Commission request title
     */
    title?: string;
    /**
     * Selected pricing tier code
     */
    tierCode?: string;
    /**
     * Target LED matrix resolution
     */
    targetMatrixDimensions?: string | null;
    /**
     * Current commission lifecycle status across 13 states
     */
    status?: StaffCommissionQueueItem.status;
    /**
     * Initial package/configuration price in VND
     */
    initialPrice?: number;
    /**
     * Accumulated extra revision fee in VND
     */
    extraRevisionFee?: number;
    /**
     * Total commission price in VND (initialPrice + extraRevisionFee)
     */
    totalPrice?: number;
    /**
     * Number of free revisions consumed
     */
    revisionsUsed?: number;
    /**
     * Maximum free revisions included in the commission
     */
    maxRevisions?: number;
    /**
     * Assigned staff employee ID
     */
    assignedStaffId?: number | null;
    /**
     * Assigned staff employee full name
     */
    assignedStaffName?: string | null;
    /**
     * Assigned graphic designer employee ID
     */
    assignedDesignerId?: number | null;
    /**
     * Assigned graphic designer employee full name
     */
    assignedDesignerName?: string | null;
    /**
     * Whether the commission processing has exceeded SLA timeline
     */
    isSlaOverdue?: boolean;
    /**
     * Quotation payment expiration timestamp in UTC
     */
    quoteExpiresAt?: string | null;
    /**
     * SLA due timestamp in UTC
     */
    slaDueAt?: string | null;
    /**
     * Timestamp when the commission request was submitted in UTC
     */
    createdAt?: string;
    /**
     * Timestamp when the commission request was last updated in UTC
     */
    updatedAt?: string;
};
export namespace StaffCommissionQueueItem {
    /**
     * Current commission lifecycle status across 13 states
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
}

