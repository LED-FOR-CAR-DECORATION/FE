/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ManagementCommissionAttachmentItem } from './ManagementCommissionAttachmentItem';
import type { ManagementCommissionRevisionRequestItem } from './ManagementCommissionRevisionRequestItem';
import type { ManagementCommissionSubmissionItem } from './ManagementCommissionSubmissionItem';
/**
 * Full internal management details of a commission ticket, including customer profile, full draft submission history, assignment metadata, and SLA timestamps
 */
export type ManagementCommissionDetailResponse = {
    /**
     * Unique commission request ID
     */
    commissionId: number;
    /**
     * Customer ID who requested the commission
     */
    customerId: number;
    /**
     * Customer full name
     */
    customerName?: string | null;
    /**
     * Customer email address
     */
    customerEmail?: string | null;
    /**
     * Customer phone number
     */
    customerPhone?: string | null;
    /**
     * Commission request title
     */
    title: string;
    /**
     * Detailed customer artwork description
     */
    description?: string | null;
    /**
     * Selected pricing tier code
     */
    tierCode: string;
    /**
     * Target LED matrix resolution
     */
    targetMatrixDimensions?: string | null;
    /**
     * Immutable snapshot JSON of pricing configuration at creation
     */
    priceBreakdownJson?: string | null;
    /**
     * Initial package/configuration price in VND
     */
    initialPrice: number;
    /**
     * Accumulated extra revision fee in VND
     */
    extraRevisionFee: number;
    /**
     * Total commission price in VND (initialPrice + extraRevisionFee)
     */
    totalPrice: number;
    /**
     * Number of free revisions consumed
     */
    revisionsUsed: number;
    /**
     * Maximum free revisions included in the commission
     */
    maxRevisions: number;
    /**
     * Current commission lifecycle status across 13 states
     */
    status: ManagementCommissionDetailResponse.status;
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
    isSlaOverdue: boolean;
    /**
     * Active SePay payment code when payment is pending
     */
    activePaymentCode?: string | null;
    /**
     * Final approved submission ID
     */
    approvedSubmissionId?: number | null;
    /**
     * Reason provided if the commission request was rejected
     */
    rejectionReason?: string | null;
    /**
     * Whether the commission chat channel is currently active
     */
    chatActive: boolean;
    /**
     * Quotation payment expiration timestamp in UTC
     */
    quoteExpiresAt?: string | null;
    /**
     * SLA due timestamp in UTC
     */
    slaDueAt?: string | null;
    /**
     * Auto-completion deadline timestamp in UTC
     */
    autoCompleteAt?: string | null;
    /**
     * Timestamp when the commission request was submitted in UTC
     */
    createdAt: string;
    /**
     * Timestamp when the commission request was last updated in UTC
     */
    updatedAt?: string | null;
    /**
     * List of reference attachments uploaded by customer
     */
    attachments: Array<ManagementCommissionAttachmentItem>;
    /**
     * Full internal draft submission history including pending review and rejected drafts
     */
    submissions: Array<ManagementCommissionSubmissionItem>;
    /**
     * Customer revision briefs in revision order (superseded briefs excluded). The designer works on the entry whose status is CONFIRMED (waiting for the designer's estimate) or IN_PROGRESS.
     */
    revisionRequests: Array<ManagementCommissionRevisionRequestItem>;
};
export namespace ManagementCommissionDetailResponse {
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

