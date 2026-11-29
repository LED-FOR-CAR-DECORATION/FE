/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ManagedBundleResponse = {
    bundleId?: number;
    productId?: number;
    bundleName?: string;
    description?: string;
    originalPrice?: number;
    bundlePrice?: number;
    status?: string;
    itemCount?: number;
    /**
     * PERF-15: thumbnail of the linked store product
     */
    thumbnailUrl?: string | null;
    /**
     * PERF-15: last update of the linked store product (its creation time if never updated)
     */
    updatedAt?: string | null;
};

