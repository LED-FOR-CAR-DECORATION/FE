/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Device } from './Device';
/**
 * Fulfillment state of one order line
 */
export type ItemOptions = {
    orderItemId?: number;
    productId?: number;
    productName?: string;
    productType?: string;
    /**
     * Units the link endpoint accepts for this line
     */
    requiredCount?: number;
    /**
     * Units already linked to this line
     */
    linkedCount?: number;
    /**
     * LED models a device for this line may have
     */
    modelIds?: Array<number>;
    /**
     * Devices linked to this line
     */
    linkedDevices?: Array<Device>;
    /**
     * IN_STOCK devices of the line models (capped per model)
     */
    inStockCandidates?: Array<Device>;
    /**
     * Total IN_STOCK devices of the line models (not capped)
     */
    inStockCount?: number;
};

