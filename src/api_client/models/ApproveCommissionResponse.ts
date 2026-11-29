/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PaymentSessionResponse } from './PaymentSessionResponse';
/**
 * Response returned upon successful approval of a commission request, including quote expiration and active payment session
 */
export type ApproveCommissionResponse = {
    /**
     * Unique commission request identifier
     */
    commissionId: number;
    /**
     * Customer artwork title
     */
    title: string;
    /**
     * Updated lifecycle status of the commission request
     */
    status: ApproveCommissionResponse.status;
    /**
     * Employee account identifier of the staff member assigned to this ticket
     */
    assignedStaffId: number;
    /**
     * ISO-8601 UTC timestamp when customer payment quote expires (+72h)
     */
    quoteExpiresAt: string;
    /**
     * Active SePay transfer reference code
     */
    activePaymentCode: string;
    /**
     * Initial payable amount in VND
     */
    payableAmount: number;
    /**
     * SePay VietQR payment session details for initial commission deposit
     */
    paymentSession: PaymentSessionResponse;
    /**
     * ISO-8601 UTC timestamp when the commission request was updated
     */
    updatedAt: string;
};
export namespace ApproveCommissionResponse {
    /**
     * Updated lifecycle status of the commission request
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

