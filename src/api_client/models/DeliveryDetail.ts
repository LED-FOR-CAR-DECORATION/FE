/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Snapshotted recipient shipping details and operational delivery metrics
 */
export type DeliveryDetail = {
    /**
     * Assigned shipping carrier
     */
    carrier: string;
    /**
     * Snapshotted recipient full name
     */
    recipientName: string;
    /**
     * Snapshotted recipient phone number
     */
    recipientPhone: string;
    /**
     * Snapshotted full delivery street address
     */
    fullAddress: string;
    /**
     * Snapshotted delivery latitude coordinate
     */
    latitude: number;
    /**
     * Snapshotted delivery longitude coordinate
     */
    longitude: number;
    /**
     * Current shipment delivery status
     */
    deliveryStatus: DeliveryDetail.deliveryStatus;
    /**
     * Carrier waybill tracking number
     */
    trackingNumber?: string | null;
    /**
     * Carrier live map tracking URL
     */
    trackingUrl?: string | null;
    /**
     * Shipping fee charged by carrier in VND
     */
    carrierFee?: number | null;
    /**
     * Estimated delivery timestamp in UTC
     */
    estimatedDeliveryAt?: string | null;
    /**
     * Actual delivered timestamp in UTC
     */
    deliveredAt?: string | null;
    /**
     * Reason for delivery failure or return
     */
    failureReason?: string | null;
    /**
     * Total number of dispatch attempts made for this order
     */
    deliveryAttemptCount: number;
    /**
     * Maximum allowed dispatch attempts (1 initial + 2 redeliveries)
     */
    maxDeliveryAttempts: number;
};
export namespace DeliveryDetail {
    /**
     * Current shipment delivery status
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

