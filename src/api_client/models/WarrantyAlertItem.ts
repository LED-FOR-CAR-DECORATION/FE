/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Open warranty claim alert
 */
export type WarrantyAlertItem = {
    /**
     * Warranty ticket identifier
     */
    ticketId?: string;
    /**
     * Customer full name
     */
    customerName?: string;
    /**
     * Customer email
     */
    customerEmail?: string;
    /**
     * LED hardware model name of the device
     */
    deviceModel?: string;
    /**
     * Device serial number
     */
    deviceSerial?: string;
    /**
     * Customer issue description
     */
    issueDescription?: string;
    /**
     * Claim submission timestamp (ISO-8601 UTC)
     */
    reportedDate?: string;
    /**
     * Claim status (PENDING, APPROVED)
     */
    status?: string;
};

