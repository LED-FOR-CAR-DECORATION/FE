/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PaginationMeta } from './PaginationMeta';
import type { StaffCommissionQueueItem } from './StaffCommissionQueueItem';
/**
 * Paginated list of staff commission queue items for internal management
 */
export type StaffCommissionQueueResponse = {
    /**
     * Paginated list of staff commission queue summary items
     */
    items?: Array<StaffCommissionQueueItem>;
    /**
     * Standard pagination metadata
     */
    meta?: PaginationMeta;
};

