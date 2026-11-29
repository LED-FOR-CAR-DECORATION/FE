/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * LED model inventory alert item
 */
export type LowStockLedItem = {
    /**
     * Linked product identifier
     */
    productId?: string;
    /**
     * LED model identifier / code
     */
    modelCode?: string;
    /**
     * Full LED hardware model name
     */
    name?: string;
    /**
     * Matrix resolution dimensions
     */
    dimensions?: string;
    /**
     * Current in-stock inventory count
     */
    currentStock?: number;
    /**
     * Configured minimum safety stock threshold
     */
    minimumStock?: number;
    /**
     * Units currently reserved in pending processing orders
     */
    reserved?: number;
    /**
     * Catalog unit price in VND
     */
    unitPrice?: number;
    /**
     * Restock urgency level (CRITICAL if 0, LOW if < 5, NORMAL otherwise)
     */
    urgency?: string;
};

