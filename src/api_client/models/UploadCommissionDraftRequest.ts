/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Request payload for a designer to submit an artwork draft version for a commission
 */
export type UploadCommissionDraftRequest = {
    /**
     * objectKey returned by POST /api/media/upload-url with purpose COMMISSION_DRAFT for this commission
     */
    imageUrl: string;
    /**
     * Optional draft notes from the designer for staff internal review
     */
    designerNote?: string;
    /**
     * Required character version ID belonging to a COMMISSION character owned by the designer
     */
    characterVersionId: number;
};

