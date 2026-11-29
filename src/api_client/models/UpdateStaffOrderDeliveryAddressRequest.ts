/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Request payload for staff to update recipient delivery contact/address before dispatching or redelivering an order
 */
export type UpdateStaffOrderDeliveryAddressRequest = {
    /**
     * Updated recipient full name
     */
    recipientName: string;
    /**
     * Updated recipient phone number
     */
    recipientPhone: string;
    /**
     * Updated full street delivery address
     */
    fullAddress: string;
    /**
     * Optional updated latitude coordinate (retains existing coordinate if omitted)
     */
    latitude?: number | null;
    /**
     * Optional updated longitude coordinate (retains existing coordinate if omitted)
     */
    longitude?: number | null;
};

