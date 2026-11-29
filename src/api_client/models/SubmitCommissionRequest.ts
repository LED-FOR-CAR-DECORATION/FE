/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CommissionAttachmentItemRequest } from './CommissionAttachmentItemRequest';
import type { SelectedOptionItem } from './SelectedOptionItem';
/**
 * Request payload for submitting a custom artwork commission request
 */
export type SubmitCommissionRequest = {
    /**
     * Title of the custom commission artwork
     */
    title: string;
    /**
     * Detailed description of the artwork requirements
     */
    description?: string;
    /**
     * Pricing tier code (defaults to CUSTOM when omitted; supports active presets if configured)
     */
    tierCode?: string;
    /**
     * Unified rule selections across active SINGLE_SELECT, MULTI_SELECT, QUANTITY, and TEXT_INPUT pricing rules
     */
    selectedOptions?: Array<SelectedOptionItem>;
    /**
     * Optional reference image attachments uploaded beforehand via media service (max 5)
     */
    attachments?: Array<CommissionAttachmentItemRequest>;
    /**
     * Open initial checkout immediately for the server-calculated price
     */
    openPaymentImmediately?: boolean;
};

