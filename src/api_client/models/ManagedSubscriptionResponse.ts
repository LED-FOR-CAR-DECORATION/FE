/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ManagedSubscriptionResponse = {
    subscriptionDetailId?: number;
    productId?: number;
    planCode?: string;
    planName?: string;
    basePrice?: number;
    isLifetime?: boolean;
    durationDays?: number;
    allAccessCharacters?: boolean;
    maxCommissionRevisions?: number;
    maxMobileProfiles?: number;
    maxDiyDesigns?: number;
    status?: ManagedSubscriptionResponse.status;
    createdAt?: string;
    /**
     * PERF-15: thumbnail of the linked store product
     */
    thumbnailUrl?: string | null;
    /**
     * PERF-15: last update of the linked store product (its creation time if never updated)
     */
    updatedAt?: string | null;
};
export namespace ManagedSubscriptionResponse {
    export enum status {
        UNPUBLISHED = 'UNPUBLISHED',
        PUBLISHED = 'PUBLISHED',
        ARCHIVED = 'ARCHIVED',
        DELETED = 'DELETED',
    }
}

