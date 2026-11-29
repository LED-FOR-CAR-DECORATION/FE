/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { LedSpecRequest } from './LedSpecRequest';
/**
 * Request body for creating a standalone LED hardware model
 */
export type CreateLedModelRequest = {
    /**
     * Unique LED hardware model display name
     */
    modelName: string;
    /**
     * Available warehouse stock quantity (>= 0)
     */
    stockQuantity: number;
    /**
     * Structured technical specifications
     */
    spec: LedSpecRequest;
};

