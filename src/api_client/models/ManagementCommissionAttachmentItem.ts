/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Customer reference image attachment
 */
export type ManagementCommissionAttachmentItem = {
    /**
     * Attachment identifier
     */
    attachmentId: number;
    /**
     * URL of reference image
     */
    imageUrl: string;
    /**
     * Caption or note describing reference image
     */
    caption?: string | null;
    /**
     * Display order index
     */
    displayOrder: number;
    /**
     * Timestamp when attachment was uploaded
     */
    createdAt: string;
};

