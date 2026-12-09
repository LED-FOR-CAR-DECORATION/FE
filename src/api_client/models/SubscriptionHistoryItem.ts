/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Expired or inactive customer subscription record
 */
export type SubscriptionHistoryItem = {
    subscriptionId?: number;
    productId?: number;
    orderId?: number;
    planCode?: string;
    planName?: string;
    isLifetime?: boolean;
    durationDays?: number;
    allAccessCharacters?: boolean;
    maxCommissionRevisions?: number;
    maxMobileProfiles?: number;
    maxDiyDesigns?: number;
    status?: string;
    activatedAt?: string;
    expiresAt?: string;
    paidPrice?: number;
};

