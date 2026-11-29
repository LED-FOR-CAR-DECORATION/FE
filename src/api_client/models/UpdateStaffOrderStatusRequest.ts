/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Request payload for manually transitioning an order status by internal staff
 */
export type UpdateStaffOrderStatusRequest = {
    /**
     * Target order status allowed for manual staff transitions (CANCELLED normalizes to CANCELED)
     */
    status: UpdateStaffOrderStatusRequest.status;
    /**
     * Optional operational reason or refund/failure note recorded by staff
     */
    reason?: string | null;
};
export namespace UpdateStaffOrderStatusRequest {
    /**
     * Target order status allowed for manual staff transitions (CANCELLED normalizes to CANCELED)
     */
    export enum status {
        PROCESSING = 'PROCESSING',
        REFUNDED = 'REFUNDED',
        CANCELED = 'CANCELED',
        CANCELLED = 'CANCELLED',
    }
}

