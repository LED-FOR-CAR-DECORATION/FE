/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Designer's delivery estimate for the confirmed revision (BR-FL3-14)
 */
export type InputRevisionEstimateRequest = {
    /**
     * Hours the designer needs to deliver the revised draft (1..72). The customer sees this plus a 24h buffer.
     */
    estimatedHours: number;
};

