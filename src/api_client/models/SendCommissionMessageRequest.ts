/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Request payload for sending a TEXT or IMAGE message in an active commission chat room
 */
export type SendCommissionMessageRequest = {
    /**
     * Message type (`TEXT` or `IMAGE`). Defaults to `TEXT` if omitted.
     */
    messageType?: SendCommissionMessageRequest.messageType;
    /**
     * Message text body (required for `TEXT`, optional caption for `IMAGE`)
     */
    content?: string;
    /**
     * objectKey returned by POST /api/media/upload-url with purpose COMMISSION_CHAT for this commission (required for `IMAGE`). Responses return a short-lived signed URL in this field.
     */
    mediaUrl?: string;
};
export namespace SendCommissionMessageRequest {
    /**
     * Message type (`TEXT` or `IMAGE`). Defaults to `TEXT` if omitted.
     */
    export enum messageType {
        SYSTEM = 'SYSTEM',
        TEXT = 'TEXT',
        IMAGE = 'IMAGE',
        DELIVERABLE_CARD = 'DELIVERABLE_CARD',
        EXTRA_FEE_CARD = 'EXTRA_FEE_CARD',
    }
}

