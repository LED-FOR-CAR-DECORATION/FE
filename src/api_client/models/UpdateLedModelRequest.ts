/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { LedSpecRequest } from './LedSpecRequest';
/**
 * Request body for updating an LED hardware model
 */
export type UpdateLedModelRequest = {
    /**
     * Unique LED hardware model display name
     */
    modelName: string;
    /**
     * Warehouse stock quantity (>= 0)
     */
    stockQuantity: number;
    /**
     * Structured technical specifications
     */
    spec: LedSpecRequest;
};

