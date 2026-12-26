/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CreateSubscriptionRequest = {
    planName: string;
    planCode: string;
    basePrice: number;
    description?: string;
    thumbnailUrl?: string;
    galleryUrls?: Array<string>;
    isLifetime: boolean;
    durationDays?: number;
    allAccessCharacters?: boolean;
    maxCommissionRevisions?: number;
    maxMobileProfiles?: number;
    maxDiyDesigns?: number;
    tagIds?: Array<number>;
};

