/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Single order, order line item, or commission contributing to dashboard revenue
 */
export type RevenueSourceItem = {
    /**
     * Source entity type: ORDER or COMMISSION
     */
    sourceType?: string;
    /**
     * Numeric orderId or commissionId
     */
    referenceId?: number;
    /**
     * Display reference code
     */
    referenceCode?: string;
    /**
     * Customer full name
     */
    customerName?: string;
    /**
     * Customer email
     */
    customerEmail?: string;
    /**
     * Current order or commission status
     */
    status?: string;
    /**
     * Order type (PHYSICAL, DIGITAL, MIXED, SUBSCRIPTION, COMMISSION)
     */
    orderType?: string;
    /**
     * Store product ID (null for commissions or multi-item ALL order summary)
     */
    productId?: number;
    /**
     * Product name, commission title, or order item summary
     */
    itemName?: string;
    /**
     * Category code (HARDWARE, COMMISSION, Bundle, CHARACTER, SUBSCRIPTION, MIXED)
     */
    category?: string;
    /**
     * Quantity contributed by this row
     */
    quantity?: number;
    /**
     * Unit price (VND)
     */
    unitPrice?: number;
    /**
     * Exact amount contributed to the drilled metric (VND)
     */
    contributionAmount?: number;
    /**
     * Full order/commission total amount (VND)
     */
    orderTotalAmount?: number;
    /**
     * Order/commission creation timestamp (UTC)
     */
    createdAt?: string;
};

