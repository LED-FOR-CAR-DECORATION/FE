/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CommissionMessageResponse } from './CommissionMessageResponse';
import type { StaffCommissionQueueItem } from './StaffCommissionQueueItem';
/**
 * Internal inbox conversation: commission queue summary + latest chat message
 */
export type StaffConversationItem = {
    /**
     * Commission queue summary (same shape as GET /api/management/commissions)
     */
    commission?: StaffCommissionQueueItem;
    /**
     * Latest chat message, null when the room has no message yet
     */
    lastMessage?: CommissionMessageResponse;
};

