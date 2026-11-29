/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Query parameters for listing and filtering orders in the staff fulfillment queue
 */
export type StaffOrderFilterRequest = {
    /**
     * Filter by one or more order statuses (`status=A,B` or repeated `status`). Defaults to PROCESSING and PARTIALLY_FULFILLED when omitted
     */
    status?: any[] | null;
    /**
     * Filter by latest payment transaction status
     */
    paymentStatus?: StaffOrderFilterRequest.paymentStatus;
    /**
     * Filter by shipping delivery status
     */
    deliveryStatus?: StaffOrderFilterRequest.deliveryStatus;
    /**
     * Embed extra data in each item. `detail` attaches the same payload as GET /api/management/staff/orders/{id} (customer, items, delivery, payment)
     */
    expand?: string | null;
    /**
     * Zero-based page index (0 to 1000000)
     */
    page?: number;
    /**
     * Page size (1 to 50)
     */
    size?: number;
};
export namespace StaffOrderFilterRequest {
    /**
     * Filter by latest payment transaction status
     */
    export enum paymentStatus {
        PENDING = 'PENDING',
        SUCCESS = 'SUCCESS',
        EXPIRED = 'EXPIRED',
        FAILED = 'FAILED',
        REFUNDED = 'REFUNDED',
    }
    /**
     * Filter by shipping delivery status
     */
    export enum deliveryStatus {
        PENDING = 'PENDING',
        ASSIGNED = 'ASSIGNED',
        PICKED_UP = 'PICKED_UP',
        SHIPPING = 'SHIPPING',
        DELIVERED = 'DELIVERED',
        FAILED = 'FAILED',
        RETURNED = 'RETURNED',
    }
}

