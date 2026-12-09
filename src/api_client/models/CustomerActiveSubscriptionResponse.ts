/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Customer active subscription plan entitlement details
 */
export type CustomerActiveSubscriptionResponse = {
    /**
     * Customer subscription identifier
     */
    subscriptionId?: number;
    /**
     * Store product identifier of the subscription plan
     */
    productId?: number;
    /**
     * Order identifier that granted the subscription (if purchased via order)
     */
    orderId?: number;
    /**
     * Canonical subscription plan code
     */
    planCode?: string;
    /**
     * Display name of the subscription plan
     */
    planName?: string;
    /**
     * Whether the subscription is valid for lifetime
     */
    isLifetime?: boolean;
    /**
     * Duration in days for non-lifetime plans
     */
    durationDays?: number;
    /**
     * Whether this plan unlocks all published store characters
     */
    allAccessCharacters?: boolean;
    /**
     * Complimentary commission revisions granted per commission request
     */
    maxCommissionRevisions?: number;
    /**
     * Legacy compatibility field matching maxCommissionRevisions
     */
    remainingCommissionRevisions?: number;
    /**
     * Maximum mobile device profiles allowed
     */
    maxMobileProfiles?: number;
    /**
     * Maximum mobile DIY pixel-art designs allowed
     */
    maxDiyDesigns?: number;
    /**
     * Activation timestamp
     */
    activatedAt?: string;
    /**
     * Expiration timestamp (null for lifetime plans)
     */
    expiresAt?: string;
    /**
     * Purchase price paid for this subscription (or base price if granted without order)
     */
    paidPrice?: number;
};

