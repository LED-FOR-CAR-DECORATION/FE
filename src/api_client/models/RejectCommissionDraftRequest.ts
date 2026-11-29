/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Request payload for staff to reject a designer's commission draft internally
 */
export type RejectCommissionDraftRequest = {
    /**
     * Optional specific submission ID to reject. When omitted, the latest PENDING_STAFF_REVIEW draft for the commission is rejected.
     */
    submissionId?: number;
    /**
     * Internal QA review feedback note explaining what the designer needs to revise
     */
    reviewNote: string;
};

