/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PaymentSessionResponse } from './PaymentSessionResponse';
/**
 * Confirmed revision and optional extra-fee payment session
 */
export type ConfirmRevisionCardResponse = {
    /**
     * Commission ID
     */
    commissionId?: number;
    /**
     * Confirmed chat message ID
     */
    messageId?: number;
    /**
     * Current commission state
     */
    status?: ConfirmRevisionCardResponse.status;
    /**
     * Consumed customer revisions; paid revision is consumed after payment
     */
    revisionsUsed?: number;
    /**
     * Accumulated extra revision fee in VND
     */
    extraRevisionFee?: number;
    /**
     * Payment session for paid revisions; null for free revisions
     */
    paymentSession?: PaymentSessionResponse;
};
export namespace ConfirmRevisionCardResponse {
    /**
     * Current commission state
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

