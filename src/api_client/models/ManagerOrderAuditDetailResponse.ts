/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { OrderLineItem } from './OrderLineItem';
/**
 * Detailed order audit breakdown for manager dashboard drill-down
 */
export type ManagerOrderAuditDetailResponse = {
    orderId?: number;
    referenceCode?: string;
    customerName?: string;
    customerEmail?: string;
    status?: string;
    orderType?: string;
    subtotal?: number;
    shippingFee?: number;
    totalAmount?: number;
    createdAt?: string;
    paymentCode?: string;
    paymentGateway?: string;
    paymentStatus?: string;
    paidAt?: string;
    items?: Array<OrderLineItem>;
};

