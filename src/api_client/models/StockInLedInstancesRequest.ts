/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { StockInLedInstanceItem } from './StockInLedInstanceItem';
/**
 * Request body to stock in one or more physical LED hardware instances for a specific LED model
 */
export type StockInLedInstancesRequest = {
    /**
     * Target LED hardware model identifier
     */
    modelId: number;
    /**
     * List of physical LED instances (1 to 100 units per batch) to register as IN_STOCK
     */
    items: Array<StockInLedInstanceItem>;
};

