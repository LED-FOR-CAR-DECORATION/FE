/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CommissionMessageResponse } from './CommissionMessageResponse';
import type { CustomerCommissionSummaryItem } from './CustomerCommissionSummaryItem';
/**
 * Customer inbox conversation: commission summary + latest chat message
 */
export type CustomerConversationItem = {
    /**
     * Commission summary (same shape as GET /api/commissions/my)
     */
    commission?: CustomerCommissionSummaryItem;
    /**
     * Latest chat message, null when the room has no message yet
     */
    lastMessage?: CommissionMessageResponse;
};

