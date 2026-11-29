/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Query parameters for listing commission chat conversations (inbox)
 */
export type CommissionConversationFilterRequest = {
    /**
     * Internal staff only: true = only conversations assigned to the caller
     */
    assigned?: boolean | null;
    /**
     * Zero-based page index (0 to 1000000)
     */
    page?: number;
    /**
     * Page size (1 to 100)
     */
    size?: number;
};

