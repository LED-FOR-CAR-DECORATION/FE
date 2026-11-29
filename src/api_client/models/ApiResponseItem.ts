/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Item } from './Item';
/**
 * Standard API response envelope
 */
export type ApiResponseItem = {
    /**
     * Response payload data
     */
    data?: Item;
    /**
     * Optional metadata for pagination, async jobs, or supplementary info
     */
    meta?: any;
};

