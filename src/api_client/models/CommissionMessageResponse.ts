/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Single chat message or workflow event card inside a commission chat room
 */
export type CommissionMessageResponse = {
    /**
     * Unique message identifier
     */
    messageId?: number;
    /**
     * Parent commission request identifier
     */
    commissionId?: number;
    /**
     * Sender account/employee ID (`null` for `SYSTEM` messages)
     */
    senderId?: number | null;
    /**
     * Role of the message sender (`SYSTEM`, `CUSTOMER`, `STAFF`)
     */
    senderRole?: CommissionMessageResponse.senderRole;
    /**
     * Message payload type (`SYSTEM`, `TEXT`, `IMAGE`, `DELIVERABLE_CARD`, `EXTRA_FEE_CARD`)
     */
    messageType?: CommissionMessageResponse.messageType;
    /**
     * Text body or caption
     */
    content?: string;
    /**
     * Attached image URL for `IMAGE` messages
     */
    mediaUrl?: string | null;
    /**
     * Structured JSON payload for `DELIVERABLE_CARD` or `EXTRA_FEE_CARD` messages
     */
    metadataJson?: string | null;
    /**
     * ISO-8601 UTC timestamp when the message was persisted
     */
    createdAt?: string;
};
export namespace CommissionMessageResponse {
    /**
     * Role of the message sender (`SYSTEM`, `CUSTOMER`, `STAFF`)
     */
    export enum senderRole {
        SYSTEM = 'SYSTEM',
        CUSTOMER = 'CUSTOMER',
        STAFF = 'STAFF',
        DESIGNER = 'DESIGNER',
    }
    /**
     * Message payload type (`SYSTEM`, `TEXT`, `IMAGE`, `DELIVERABLE_CARD`, `EXTRA_FEE_CARD`)
     */
    export enum messageType {
        SYSTEM = 'SYSTEM',
        TEXT = 'TEXT',
        IMAGE = 'IMAGE',
        DELIVERABLE_CARD = 'DELIVERABLE_CARD',
        EXTRA_FEE_CARD = 'EXTRA_FEE_CARD',
    }
}

