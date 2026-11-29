/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Item } from './Item';
/**
 * Standard API response envelope
 */
export type ApiResponseListItem = {
    /**
     * Response payload data
     */
    data?: Array<Item>;
    /**
     * Optional metadata for pagination, async jobs, or supplementary info
     */
    meta?: any;
};

