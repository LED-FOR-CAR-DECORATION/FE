/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { LedInstanceItem } from './LedInstanceItem';
/**
 * Result of stocking in physical LED instances for an LED hardware model
 */
export type StockInLedInstancesResponse = {
    /**
     * Target LED hardware model identifier
     */
    modelId?: number;
    /**
     * LED hardware model display name
     */
    modelName?: string;
    /**
     * Number of physical instances added in this batch
     */
    importedCount?: number;
    /**
     * Updated available stock quantity on the LED model
     */
    stockQuantity?: number;
    /**
     * Updated LED model availability status
     */
    modelStatus?: StockInLedInstancesResponse.modelStatus;
    /**
     * Created IN_STOCK LED instances with signed factory QR payloads
     */
    items?: Array<LedInstanceItem>;
};
export namespace StockInLedInstancesResponse {
    /**
     * Updated LED model availability status
     */
    export enum modelStatus {
        ACTIVE = 'ACTIVE',
        OUT_OF_STOCK = 'OUT_OF_STOCK',
        DEPRECATED = 'DEPRECATED',
    }
}

