/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Reference image attachment item
 */
export type CommissionAttachmentItemRequest = {
    /**
     * objectKey returned by POST /api/media/upload-url with purpose COMMISSION_REFERENCE by this customer
     */
    imageUrl: string;
    /**
     * Optional caption for the reference image
     */
    caption?: string;
};

