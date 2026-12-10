/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CustomerActiveSubscriptionResponse } from './CustomerActiveSubscriptionResponse';
import type { SubscriptionHistoryItem } from './SubscriptionHistoryItem';
/**
 * Aggregated subscription entitlements, active plans, and history for the authenticated customer
 */
export type CustomerSubscriptionBenefitsResponse = {
    /**
     * Whether the customer currently has at least one active, non-expired subscription
     */
    hasActiveSubscription?: boolean;
    /**
     * Whether all published store characters are unlocked
     */
    allAccessCharacters?: boolean;
    /**
     * Default mobile text-profile limit for free accounts
     */
    defaultMobileProfiles?: number;
    /**
     * Effective maximum mobile text-profile limit currently granted
     */
    maxMobileProfiles?: number;
    /**
     * Default mobile DIY pixel-art design limit for free accounts
     */
    defaultDiyDesigns?: number;
    /**
     * Effective maximum mobile DIY pixel-art design limit currently granted
     */
    maxDiyDesigns?: number;
    /**
     * Default free commission revisions per commission request
     */
    defaultCommissionRevisions?: number;
    /**
     * Effective free commission revisions per commission request currently granted
     */
    maxCommissionRevisions?: number;
    /**
     * Automatic upgrade discount available when upgrading from a Full-Char-Only plan to Ultimate
     */
    upgradeCreditAvailable?: number;
    /**
     * Currently active, non-expired subscription plans owned by the customer
     */
    activeSubscriptions?: Array<CustomerActiveSubscriptionResponse>;
    /**
     * Expired or inactive historical subscription records owned by the customer
     */
    subscriptionHistory?: Array<SubscriptionHistoryItem>;
};

