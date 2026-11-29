/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * CMS-25: commission assignment after a manager/admin reassignment
 */
export type ReassignCommissionResponse = {
    /**
     * Unique commission request ID
     */
    commissionId: number;
    /**
     * Lifecycle status (never changed by a reassignment)
     */
    status: ReassignCommissionResponse.status;
    /**
     * Assigned staff employee ID
     */
    assignedStaffId?: number | null;
    /**
     * Assigned designer employee ID
     */
    assignedDesignerId?: number | null;
    /**
     * When the designer owes the next deliverable; reset when a designer is reassigned during work
     */
    slaDueAt?: string | null;
    /**
     * Whether sla_due_at has passed
     */
    isSlaOverdue: boolean;
    /**
     * Timestamp of the update
     */
    updatedAt: string;
};
export namespace ReassignCommissionResponse {
    /**
     * Lifecycle status (never changed by a reassignment)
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

