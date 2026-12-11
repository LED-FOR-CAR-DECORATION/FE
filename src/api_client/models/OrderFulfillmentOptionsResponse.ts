/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ItemOptions } from './ItemOptions';
/**
 * LED hardware requirements, linked devices and in-stock candidates for each physical line of an order
 */
export type OrderFulfillmentOptionsResponse = {
    /**
     * Order identifier
     */
    orderId?: number;
    /**
     * Current order status
     */
    status?: OrderFulfillmentOptionsResponse.status;
    /**
     * Whether devices can be linked now (status PROCESSING or PARTIALLY_FULFILLED)
     */
    linkable?: boolean;
    /**
     * LED units required by the whole order (same figure as the link endpoint progress)
     */
    orderRequiredCount?: number;
    /**
     * LED units already linked to the order
     */
    orderLinkedCount?: number;
    /**
     * One entry per line that carries LED hardware (LED products and Bundles with LED items)
     */
    items?: Array<ItemOptions>;
};
export namespace OrderFulfillmentOptionsResponse {
    /**
     * Current order status
     */
    export enum status {
        PENDING_PAYMENT = 'PENDING_PAYMENT',
        PROCESSING = 'PROCESSING',
        PARTIALLY_FULFILLED = 'PARTIALLY_FULFILLED',
        SHIPPING = 'SHIPPING',
        DELIVERED = 'DELIVERED',
        COMPLETED = 'COMPLETED',
        DELIVERY_FAILED = 'DELIVERY_FAILED',
        REFUNDED = 'REFUNDED',
        CANCELED = 'CANCELED',
    }
}

