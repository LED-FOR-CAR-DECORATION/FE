/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * CMS-25: manager/admin override of a commission's assigned staff member and/or designer
 */
export type ReassignCommissionRequest = {
    /**
     * New assigned STAFF employee ID; omit to keep the current staff member
     */
    staffId?: number | null;
    /**
     * New assigned DESIGNER employee ID; omit to keep the current designer
     */
    designerId?: number | null;
    /**
     * Why the ticket is being reassigned (internal, never shown to the customer)
     */
    reason: string;
};

