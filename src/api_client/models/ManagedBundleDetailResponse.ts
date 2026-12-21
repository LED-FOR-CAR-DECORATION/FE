/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BundleItemDetail } from './BundleItemDetail';
/**
 * Managed store bundle detail payload including resolved component items
 */
export type ManagedBundleDetailResponse = {
    bundleId?: number;
    productId?: number;
    bundleName?: string;
    description?: string;
    thumbnailUrl?: string;
    galleryUrls?: Array<string>;
    originalPrice?: number;
    bundlePrice?: number;
    status?: string;
    tagIds?: Array<number>;
    items?: Array<BundleItemDetail>;
};

